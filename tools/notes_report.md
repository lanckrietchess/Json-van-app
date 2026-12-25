# The notes of the opening courses: what changed (9.129.0, 25 December 2026)

Made by `python3 tools/notes_clean.py content.json --write`. Only texts changed: every move, line, level, chapter and arrow is the same as before. The full old texts stay in `sources/` and in the history of `content.json`.

- 589 moves got another text.
- Characters on those moves: 394,472 before, 195,362 now.
- Moves with more than one text: 278 before, 138 now (the app shows the best one, the others fold).

## Chess mistakes in the texts that are corrected

- was: The queen sidesteps and keeps an eye on the queenside. Trying to hold the extra pawn with 8.Qxe4?? Nxe4 simply loses a piece.
  now: Our knight attacked the queen, so she steps aside. Material is even and our position has no weaknesses: ...Be7, castle, and later ...c5.
- was: 9.b3 cxb3 10.axb3 Bb7 11.Bb2 Qe2 Black simply completed development
  now: 9.b3 cxb3 10.axb3 Bb7 11.Bb2 Black simply completed development
- was: White has won material and the game. You do not need to memorise this far - just remember the pattern: e5, Nb3, Bxh7+, Ng5+, and bring the queen.
  now: You do not need to memorise this far. Remember the pattern: e5, Nb3, Bxh7+, Ng5+, and bring the queen. One honest detail: 17.Qh3 is stronger than 17.Qg3. Here White is two pawns up, but the knight on a8 cannot get out any more, so the game is about even.
- was: so this position is winning for us in the long run.
  now: so in the long run this position is better for us.
- was: The knight cannot be taken (16...Bxf5 17.Bxf5 leaves White with the bishop pair and a huge lead in development, since Black must then also worry about Qxd5) so Black has to let it stand.
  now: From f5 the knight looks at d6, g7 and h6. Black can take it: 16...Bxf5 17.Bxf5 gives White the two bishops, and the game stays about even.
- was: Lakdawala's own treatment of 8.Be2 reaches the same verdict from a slightly different move order (...Bb7, ...a6, ...c5 rather than an immediate ...b4), which is a reassuring cross-check: two independent sources agree that the passive bishop retreat simply hand
  now: The passive bishop retreat simply gives Black a comfortable game.

## Caro-Kann: Advance: 3...c5 4.c3

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 | text for the maker removed; 3 texts became 2 | WELCOME TO YOUR BLACK REPERTOIRE. THE BIG IDEA: you answer everything with 1...c6. - Again… | WELCOME TO YOUR BLACK REPERTOIRE. The big idea: you answer everything with 1...c6. - Against 1.e4 you get a Caro-Kann. - Against 1.d4 you get a Slav o… |
| 1.e4 c6 | 3 texts became 2 | AT THIS LEVEL YOUR OPPONENTS PREPARE. Everything in the first two courses stays correct. W… | The move that makes the whole repertoire work. We prepare ...d5 while keeping the c8-bishop free - unlike the French, where that bishop gets locked in… |
| 1.e4 c6 2.d4 d5 | text for the maker removed; 8 texts became 3 | Let's get to work. | Now White must decide what to do with the tension: - 3.e5, the Advance: by far the most common - 3.Nc3 or 3.Nd2, the Classical - 3.exd5, the Exchange,… |
| 1.e4 c6 2.d4 d5 3.e5 c5 | 4 texts became one | Our line, as before. Now the details. | OUR MOVE, AND THE HEART OF THIS COURSE. WHY WE PLAY IT: we head for a French pawn structure, but WITHOUT the bad bishop. In the French, Black's light-… |
| 1.e4 c6 2.d4 d5 3.e5 c5 4.c3 | text for the maker removed; 3 texts became one | The most natural move, and the one you will face most often. White props up d4. GOOD NEWS:… | The most natural move, and the one you will face most often. White props up d4. GOOD NEWS: this is exactly what we want. 4.c3 gives us a French struct… |
| 1.e4 c6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 cxd4 | text for the maker removed; 2 texts became one | THE SIMPLE ROUTE, and your main line at this level. We release the tension and get a clear… | THE SIMPLE ROUTE, and your main line at this level. We release the tension and get a clear, understandable position. At higher levels players keep the… |
| 1.e4 c6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 cxd4 6.cxd4 Bg4 | 2 texts became one | THE POINT OF THE WHOLE VARIATION. Our bishop comes out BEFORE we play ...e6. In the French… | THE POINT OF THE WHOLE VARIATION. Our bishop comes out BEFORE we play ...e6. In the French this bishop is Black's problem piece; here it is already so… |
| …  2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 cxd4 6.cxd4 Bg4 7.Be2 e6 | 3 texts became 2 | Now we build the French structure. Our position is solid and every piece has a square. OUR… | Now we build the French structure. Our position is solid and every piece has a square. OUR STANDARD PLAN FROM HERE: 1. Finish development with ...Nge7… |
| … cxd4 6.cxd4 Bg4 7.Be2 e6 8.O-O Nge7 9.Nc3 Nf5 10.Be3 Be7 | 2 texts became one | A comfortable position for Black. White has more space, we have the better bishop and a ta… | A comfortable position for Black. White has more space, we have the better bishop and a target on d4. TYPICAL MISTAKE BY WHITE: many club players try … |
| …  2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 cxd4 6.cxd4 Bg4 7.Bb5 e6 | standard sentence replaced by what the move does | This is the Caro Kann Defense Advance Botvinnik Carls Defense. I met this position 5 times… | I had this position 5 times in my own games, and this is what I play. It opens the diagonal for the bishop on f8. Stockfish says: equal (+0.1). |
| …  2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 cxd4 6.cxd4 Bg4 7.Be3 e6 | standard sentence replaced by what the move does | This is the Caro Kann Defense Advance Botvinnik Carls Defense. I met this position 7 times… | I had this position 7 times in my own games, and this is what I play. It opens the diagonal for the bishop on f8. Stockfish says: equal (-0.1). |
| 1.e4 c6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.h3 Bf5 | standard sentence replaced by what the move does | This is the Caro Kann Defense Advance Botvinnik Carls Defense. I met this position 6 times… | I had this position 6 times in my own games, and this is what I play. The bishop is out before the pawn chain closes behind it. Stockfish says: equal … |
| 1.e4 c6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.a3 cxd4 | standard sentence replaced by what the move does | This is the Caro Kann Defense Advance Botvinnik Carls Defense. I met this position 5 times… | I had this position 5 times in my own games, and this is what I play. It takes the pawn on d4. Stockfish says: they are slightly better (-0.4). |
| 1.e4 c6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Be2 | shorter or clearer wording | THE PREPARED OPPONENT'S CHOICE. White avoids the immediate pin and hopes to steer our bish… | A clever move order. White wants to put us in a mild squeeze: he hopes to force our bishop to f5 rather than the square we really want, g4. |
| 1.e4 c6 2.d4 d5 3.e5 c5 4.Nf3 Nc6 5.Bb5 cxd4 | standard sentence replaced by what the move does | This is the Caro Kann Defense Advance Botvinnik Carls Defense. I met this position 13 time… | I had this position 13 times in my own games. This is Stockfish's first choice. It takes the pawn on d4. It says: equal (-0.2). |
| … 6 5.dxc5 Bg4 6.Bb5 Qa5+ 7.Nc3 e6 8.Bxc6+ bxc6 9.Be3 Bxc5 | honest note: Stockfish knows a stronger move | - | Stronger here: 9...Bxf3 first. After 10.Qxf3 Bxc5 we are a little better. After 9...Bxc5 10.Bxc5 Qxc5 11.Qd4 White trades queens and is a little bette… |

## Caro-Kann: Advance: 4.Nf3

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.d4 d5 3.e5 c5 4.Nf3 Bg4 5.Be2 Nc6 | standard sentence replaced by what the move does | This is the Caro Kann Defense Advance Botvinnik Carls Defense. I met this position 7 times… | I had this position 7 times in my own games, and this is what I play. It develops the knight and keeps an eye on d4 and e5. Stockfish says: equal (+0.… |
| …  2.d4 d5 3.e5 c5 4.Nf3 Bg4 5.dxc5 Nc6 6.c3 e6 7.Be2 Bxf3 | 2 texts became one | A useful trade here: it removes the defender of e5 and leaves us free to attack the pawn c… | A useful trade here: it removes the defender of e5 and leaves us free to attack the pawn chain. IMPORTANT TIMING LESSON: we only grab on e5 AFTER remo… |

## Caro-Kann: Advance: 4.dxc5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.d4 d5 3.e5 c5 4.dxc5 | 4 texts became 2 | HERE THE BOOKS DISAGREE, and at your level you should know both treatments and pick one de… | White takes the pawn. This looks greedy, and it is - but you must know how to react or you are simply a pawn down. WHY WHITE DOES IT: he hopes we wast… |
| 1.e4 c6 2.d4 d5 3.e5 c5 4.dxc5 Nc6 | 5 texts became 2 | We stay with the treatment from the earlier courses. Below is the alternative so you can j… | THE RIGHT ATTITUDE, and worth repeating because it decides the whole line: we develop, we do not chase. Lakdawala lists our compensation precisely: 1.… |
| 1.e4 c6 2.d4 d5 3.e5 c5 4.dxc5 Nc6 5.Bb5 | 3 texts became 2 | The critical test. | The critical test - White pins and defends the extra pawn indirectly. |
| 1.e4 c6 2.d4 d5 3.e5 c5 4.dxc5 Nc6 5.Bb5 e6 6.Be3 Ne7 | 2 texts became one | The right square. On f6 the knight is simply kicked by e5; from e7 it heads for f5, where … | The right square. On f6 the knight would just be kicked by the e5-pawn; from e7 it heads for f5, hitting both e3 and d4. |
| …  12.Nc3 O-O 13.Qd3 Qc7 14.a3 Rfd8 15.Rac1 Rac8 16.Ne2 a5 | honest note: Stockfish knows a stronger move | - | Stockfish prefers 16...Be8 here, and then ...b6. After 16...a5 White is a little better. |
| … b5 e6 6.Be3 Ne7 7.c3 Bd7 8.Bxc6 Bxc6 9.Nf3 Nf5 10.Bd4 a5 | 3 texts became 2 | Stopping b4, which is White's only realistic way to keep the pawn. | Stopping b4, which is White's only realistic way to keep the pawn. |
| … .Be3 Ne7 7.c3 Bd7 8.Bxc6 Bxc6 9.Nf3 Nf5 10.Bd4 a5 11.O-O | shorter or clearer wording | White castles and we regain the pawn or keep full compensation. | And Black regains the pawn or gets full compensation for it. WHY WE ARE FINE EVEN A PAWN DOWN, and Lakdawala lists exactly these reasons: 1. White spe… |
| … 8.Bxc6 Bxc6 9.Nf3 Nf5 10.Bd4 a5 11.O-O Nxd4 12.Nxd4 Bxc5 | 3 texts became 2 | The pawn returns and the position is balanced. THE HONEST ASSESSMENT: this is equality, no… | The pawn returns and the position is balanced. THE HONEST ASSESSMENT: this is equality, not an advantage. If you are playing for a win with Black, you… |
| …  8.Bxc6 Bxc6 9.Nf3 Nf5 10.Bd4 a5 11.a4 Nxd4 12.Nxd4 Bxc5 | shorter or clearer wording | and Black regains the pawn with a comfortable game. | And Black regains the pawn with a comfortable game. |

## Caro-Kann: 2.d4 d5 3.e5 c5 (4.Bb5+, 4.f4)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.d4 d5 3.e5 c5 4.Bb5+ Bd7 | standard sentence replaced by what the move does | This is the Caro Kann Defense Advance Botvinnik Carls Defense. I met this position 14 time… | I had this position 14 times in my own games, and this is what I play. It blocks the check and offers a trade. Stockfish says: equal (-0.1). |
| 1.e4 c6 2.d4 d5 3.e5 c5 4.f4 Nc6 | standard sentence replaced by what the move does | This is the Caro Kann Defense Advance Botvinnik Carls Defense. I met this position 6 times… | I had this position 6 times in my own games, and this is what I play. It develops the knight and keeps an eye on d4 and e5. Stockfish says: they are s… |

## Caro-Kann: 2.d4 d5 3.exd5 cxd5 (4.Nf3, 4.Nc3, 4.Bb5+, 4.c3)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … e6 8.h3 Bh5 9.Bf4 Ne4 10.Re1 Bd6 11.Bxd6 Nxd6 12.Qc2 Bg6 | honest note: Stockfish knows a stronger move | - | Stronger here: 12...Bxf3. After 13.gxf3 Qh4 White's king is open and we are clearly better. After 12...Bg6 13.Bxg6 hxg6 the game is about even. |
| 1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Nf3 Nf6 5.Bb5+ Nc6 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 6 times in my own games. This is my own… | I had this position 6 times in my own games, and this is what I play. It blocks the check. Stockfish says: equal (-0.3). |
| 1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Nc3 Nf6 5.Bg5 Nc6 | standard sentence replaced by what the move does | This is the Caro Kann Defense Exchange Variation. I met this position 5 times in my own ga… | I had this position 5 times in my own games, and this is what I play. It develops the knight and keeps an eye on d4 and e5. Stockfish says: equal (+0.… |
| 1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Nc3 Nf6 5.Bf4 a6 | standard sentence replaced by what the move does | This is the Queens Pawn Opening Chigorin Variation. I met this position 5 times in my own … | I had this position 5 times in my own games. This is Stockfish's first choice. It takes b5 away from their pieces. It says: equal (+0.0). |

## Caro-Kann: Panov: 4.c4

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.d4 d5 3.exd5 cxd5 4.c4 Nf6 5.Nc3 e6 | 3 texts became 2 | OUR CHOICE, and the one Lakdawala recommends. WHY THIS SUITS YOU: the structure that follo… | OUR CHOICE, and the one Lakdawala recommends. WHY THIS SUITS YOU: the structure that follows is a Queen's-Gambit type position with pawns on c6 or c5,… |
| 1.e4 c6 2.d4 d5 3.exd5 cxd5 4.c4 Nf6 5.Nc3 e6 6.Nf3 Bb4 | 4 texts became 3 | The main tabiya. Lakdawala notes that many students dislike facing the Panov, because the … | The main tabiya. Lakdawala notes that many players dislike facing the Panov, because the positions are more open than elsewhere in the Caro-Kann. HIS … |
| … 4 d5 3.exd5 cxd5 4.c4 Nf6 5.Nc3 e6 6.Nf3 Bb4 7.cxd5 Nxd5 | shorter or clearer wording | and we have a comfortable game against the isolated pawn on d4. | And we have a comfortable game against the isolated pawn on d4. |
| … c4 Nf6 5.Nc3 e6 6.Nf3 Bb4 7.Bd3 dxc4 8.Bxc4 O-O 9.O-O b6 | 4 texts became 3 | PHASE ONE: SURVIVE. - Castle quickly. - Do not weaken the king with pawn moves. - Do not g… | Our standard set-up: castle, then develop the bishop to b7, where it stares down the long diagonal at White's centre. WHY ...b6 AND NOT ...a6 PLUS ...… |
| … 3 e6 6.Nf3 Bb4 7.Bd3 dxc4 8.Bxc4 O-O 9.O-O b6 10.Bg5 Bb7 | 2 texts became one | A perfectly healthy position. HOW TO THINK ABOUT THIS STRUCTURE, and this is the key lesso… | A perfectly healthy position. HOW TO THINK ABOUT THIS STRUCTURE, and this is the key lesson: White has an isolated pawn on d4. That gives him ACTIVE P… |
| … b4 7.Bd3 dxc4 8.Bxc4 O-O 9.O-O b6 10.Bg5 Bb7 11.Qd3 Nbd7 | 3 texts became 2 | The right square. From d7 the knight covers e5 and f6 and prepares ...Nf6-d5 or ...Rc8. | PHASE ONE - SURVIVE. - Castle early. Done. - Do not weaken the king with pawn moves. - Do not grab material. - Put the knight on d7, not c6, where it … |
| …  8.Bxc4 O-O 9.O-O b6 10.Bg5 Bb7 11.Qd3 Nbd7 12.Rad1 Bxc3 | 3 texts became one | A concrete decision, and one worth explaining to your students. We hand over the bishop pa… | A concrete decision, so understand why. We hand over the bishop pair. In return White's structure is permanently damaged and his grip on d5 and e4 is … |
| … 9.O-O b6 10.Bg5 Bb7 11.Qd3 Nbd7 12.Rad1 Bxc3 13.bxc3 Qc7 | 3 texts became 2 | PHASE TWO: TARGET THE PAWN. Now White's structure is damaged and the d4-pawn has no pawn s… | THE TRANSITION. We hand over the bishop pair on purpose. Why that is correct here: White's structure is now permanently damaged and his grip on d5 and… |
| … h3 Bxf3 11.Bxf3 dxc4 12.d5 Nb4 13.Qa4 Nbxd5 14.Qxc4 Nxc3 | honest note: Stockfish knows a stronger move | - | Stronger here: 14...Rc8. The rook hits the queen, and we stay clearly better. After 14...Nxc3 15.bxc3 the game is about even. |
| 1.e4 c6 2.d4 d5 3.exd5 cxd5 4.c4 Nf6 5.Nf3 Bg4 | standard sentence replaced by what the move does | This is the Queens Pawn Opening Krause Variation. I met this position 6 times in my own ga… | I had this position 6 times in my own games, and this is what I play. It pins the knight on f3 to the queen. The bishop is out before the pawn chain c… |

## Caro-Kann: Exchange: 4.Bd3

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 | 3 texts became 2 | THE EXCHANGE VARIATION. Quiet, and very common at club level. | THE EXCHANGE VARIATION. Quiet, and very common at club level. |
| 1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.Bf4 Bg4 | 2 texts became one | Bishop out before ...e6 - the rule holds here too. | Bishop out before ...e6, exactly as everywhere else in this repertoire. |
| … Bd3 Nc6 5.c3 Nf6 6.Bf4 Bg4 7.Qb3 Qd7 8.Nd2 e6 9.Ngf3 Bd6 | 2 texts became one | Offering the trade of White's good bishop. Black is completely fine and the position is ea… | Offering the trade of White's good bishop. Black is completely fine and the position is easy to play. WHY THE EXCHANGE IS NOT A DRAW: White has no wea… |
| 1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.Nf3 Bg4 | standard sentence replaced by what the move does | This is the Caro Kann Defense Exchange Variation. I met this position 7 times in my own ga… | I had this position 7 times in my own games, and this is what I play. It pins the knight on f3 to the queen. The bishop is out before the pawn chain c… |

## Caro-Kann: Tartakower: 3.Nc3 dxe4 (and 3.Nd2)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.d4 d5 3.Nc3 | shorter or clearer wording | A NOTE ON NAMES: the line we are about to play is called the Tartakower Variation, and als… | A NOTE ON NAMES: the line we are about to play is called the Tartakower Variation, and also the Korchnoi Variation or the Nimzowitsch. Same moves, dif… |
| 1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Nxf6+ exf6 | 5 texts became 3 | AN HONEST ASSESSMENT OF OUR MAIN LINE. THE CASE FOR: Johnsen and Hansen call this their fa… | THE STRUCTURE. Look at what the doubled f-pawns actually do: - f6 controls e5 AND g5. White's most natural developing move, Nf3, finds no squares. - T… |
| 1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Nxf6+ exf6 6.Nf3 | 3 texts became 2 | The natural move, and the authors say Black should be happy to see it - for the reason in … | The natural move, and the most common one you will meet. Theory here is thin, because the position is more about understanding than memorising. |
| …  c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Nxf6+ exf6 6.Nf3 Bd6 | 3 texts became 2 | Back to the main road. IF THE TARTAKOWER IS NOT FOR YOU: Lessons 10 and 11 give a complete… | THE KEY SQUARE. The bishop eyes h2, supports a later ...Re8, and takes part in the kingside play that is our main source of winning chances. |
| … e4 4.Nxe4 Nf6 5.Nxf6+ exf6 6.Nf3 Bd6 7.Bd3 O-O 8.O-O Re8 | 5 texts became 3 | ROOK FIRST. In the Speedcourse you learned the move; here is the reason. By delaying ...Bg… | THE PROVOCATION. We delay ...Bg4 deliberately so that White plays h3 - and then that pawn is a target for the rest of the game. |
| … 3 Bd6 7.Bd3 O-O 8.O-O Re8 9.c3 Nd7 10.Qc2 Nf8 11.Be3 Qa5 | 4 texts became one | THE KEY REGROUPING, and the authors point out there is little White can do to prevent it. … | THE KEY REGROUPING, and there is little White can do to prevent it. The idea is ...Qh5 and only then ...Bg4. Order matters: the queen arrives first so… |
| … e8 9.c3 Nd7 10.Qc2 Nf8 11.Be3 Qa5 12.Rfe1 Qh5 13.Bf1 Bg4 | shorter or clearer wording | and we have achieved both parts of the plan. | And we have achieved both parts of the plan. |
| … 7.Bd3 O-O 8.O-O Re8 9.c3 Nd7 10.Qc2 Nf8 11.Be3 Qa5 12.h3 | 2 texts became one | Preventing ...Bg4 - and creating the very target we want. | Trying to stop ...Bg4 - but this creates the very weakness we want. |
| …  Re8 9.c3 Nd7 10.Qc2 Nf8 11.Be3 Qa5 12.h3 Qh5 13.Qd1 Ng6 | 4 texts became one | The solid answer: keep queens on, bring the last piece towards the kingside, and continue … | The solid answer: keep the queens on, bring the last piece to the kingside, and continue. The knight is well covered here - three defenders (queen, an… |
| … d7 10.Qc2 Nf8 11.Be3 Qa5 12.h3 Qh5 13.Qd1 Ng6 14.Re1 Bd7 | shorter or clearer wording | Completing development before committing the bishop further forward. A WARNING WORTH REMEM… | Completing development before committing the bishop further forward. A WARNING WORTH REMEMBERING: do not rush ...Bg4 immediately here. Check the board… |
| … Nxe4 Nf6 5.Nxf6+ exf6 6.Nf3 Bd6 7.Bd3 O-O 8.O-O Re8 9.h3 | 3 texts became 2 | The move we provoked. Now the whole game revolves around that pawn. | The move we provoked. Now the whole game revolves around that pawn. |
| …  Nf6 5.Nxf6+ exf6 6.Nf3 Bd6 7.Bd3 O-O 8.O-O Re8 9.h3 Nd7 | 2 texts became one | Heading for f8 - the standard regrouping of the whole variation. | Heading for f8 - the standard regrouping of the whole variation. From f8 the knight defends everything and can later hop to e6 or g6. |
| … 6+ exf6 6.Nf3 Bd6 7.Bd3 O-O 8.O-O Re8 9.h3 Nd7 10.c4 Nf8 | 4 texts became 2 | THE FULL SET-UP. Memorise the picture: pawns f6 and f7, bishop d6, rook e8, knight f8. | THE COMPLETE SET-UP. Learn this picture: pawns on f6 and f7, bishop on d6, rook on e8, knight on f8. OUR PLAN, IN THREE MOVES: 1. ...Nf8 (done) - the … |
| … 3 O-O 8.O-O Re8 9.h3 Nd7 10.c4 Nf8 11.Be3 Be6 12.Rc1 Qd7 | 4 texts became 2 | THE FULL ATTACKING SCHEME. Queen and bishop both bear on h3. From here the sacrifice ...Bx… | THE FULL ATTACKING SCHEME. Queen and bishop both bear on h3. From here the sacrifice ...Bxh3 is a permanent resource, and this set-up normally causes … |
| …  Nf6 5.Nxf6+ exf6 6.Nf3 Bd6 7.Bc4 O-O 8.O-O Re8 9.h3 Nd7 | shorter or clearer wording | and once more the h3-pawn becomes our target, with ...Nf8, ...Be6 and ...Qd7 to follow. | And once more the h3-pawn becomes our target, with ...Nf8, ...Be6 and ...Qd7 to follow. |
| … d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Nxf6+ exf6 6.Nf3 Bd6 7.Be3 | 2 texts became one | White prepares Qd2 and long castling. This is the most aggressive treatment and the one yo… | White prepares Qd2 and long castling. This is the most aggressive treatment and the one you must be ready for. |
| … 6 5.Nxf6+ exf6 6.Nf3 Bd6 7.Be3 O-O 8.Qd2 Re8 9.O-O-O Be6 | 5 texts became 2 | OUR VERSION IS THE BETTER ONE, and it is worth understanding exactly why. 1. Our attack co… | OUR VERSION IS THE BETTER ONE, and it is worth understanding exactly why. 1. Our attack comes with natural developing moves: ...b5, ...a5, ...Qa5, ...… |
| …  c6 2.d4 d5 3.Nd2 dxe4 4.Nxe4 Nf6 5.Nxf6+ exf6 6.Nf3 Bd6 | standard sentence replaced by what the move does | This is the Caro Kann Defense Tartakower Variation. I met this position 7 times in my own … | I had this position 7 times in my own games, and this is what I play. It develops the bishop and keeps an eye on e5. Stockfish says: equal (-0.2). |

## Caro-Kann: Alien Gambit: 5.Ng5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Bc4 Nf6 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 6 times in my own games. This is my own… | I had this position 6 times in my own games, and this is what I play. It protects the pawn on e4. Stockfish says: you are slightly better (+0.5). |

## Caro-Kann: Fantasy: 3.f3

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.d4 d5 3.f3 | 2 texts became one | THE FANTASY VARIATION. Aggressive and popular with attacking players. White wants a big ce… | THE FANTASY VARIATION - also called the Maroczy Variation. Aggressive and popular with attacking players. White wants a big centre. |
| 1.e4 c6 2.d4 d5 3.f3 e6 | 3 texts became one | Our solid answer from the Speedcourse. At this level you should also understand the altern… | THE SAFE ANSWER, and the one to learn first. We simply build a solid French-style position. Yes, this is one of the few places in the repertoire where… |
| 1.e4 c6 2.d4 d5 3.f3 e6 4.Nc3 Bb4 5.Bf4 Ne7 | 2 texts became one | Heading for g6 or f5 to challenge the bishop, and keeping f6 free for the other knight. | Heading for g6 or f5 to hit the bishop, and keeping f6 free for the other knight. |
| 1.e4 c6 2.d4 d5 3.f3 e6 4.Nc3 Bb4 5.Bf4 Ne7 6.Qd2 O-O | 2 texts became one | Black is comfortable. White has spent a move on f3 that does not develop a piece, and we a… | Black is comfortable. White has spent a move on f3 that does not develop a piece, and we are simply better developed. RULE OF THUMB FOR ALL RARE LINES… |
| … 2.d4 d5 3.f3 e6 4.Nc3 Bb4 5.Bf4 Ne7 6.Qd2 O-O 7.O-O-O b5 | text for the maker removed; 2 texts became one | With opposite-side castling we start our attack at once. THE PRINCIPLE, and it is the same… | With opposite-side castling we start our attack at once. THE PRINCIPLE: when the kings go to opposite wings, speed beats material. Push pawns, open li… |

## Caro-Kann: 1.e4 c6 (2.Nf3, 2.c4, 2.Bc4)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.Nf3 d5 3.exd5 cxd5 4.Nc3 Nf6 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 20 times in my own games. This is my ow… | I had this position 20 times in my own games, and this is what I play. It develops the knight and keeps an eye on e4 and d5. Stockfish says: equal (-0… |
| 1.e4 c6 2.Nf3 d5 3.exd5 cxd5 4.Bb5+ Bd7 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 13 times in my own games. This is my ow… | I had this position 13 times in my own games, and this is what I play. It blocks the check and offers a trade. Stockfish says: equal (+0.1). |
| 1.e4 c6 2.Nf3 d5 3.exd5 cxd5 4.Be2 Nf6 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 6 times in my own games. This is my own… | I had this position 6 times in my own games, and this is what I play. It develops the knight and keeps an eye on e4 and d5. Stockfish says: equal (-0.… |
| 1.e4 c6 2.Nf3 d5 3.e5 Bg4 4.d4 e6 5.Be2 c5 6.c3 Nc6 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 9 times in my own games. This is my own… | I had this position 9 times in my own games, and this is what I play. It develops the knight and keeps an eye on d4 and e5. Stockfish says: equal (+0.… |
| 1.e4 c6 2.Nf3 d5 3.e5 Bg4 4.d4 e6 5.h3 Bxf3 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 9 times in my own games. This is my own… | I had this position 9 times in my own games, and this is what I play. It takes the knight on f3. Stockfish says: equal (+0.1). |
| 1.e4 c6 2.Nf3 d5 3.e5 Bg4 4.Be2 e6 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 10 times in my own games. This is my ow… | I had this position 10 times in my own games, and this is what I play. It opens the diagonal for the bishop on f8. Stockfish says: equal (-0.2). |
| 1.e4 c6 2.Nf3 d5 3.e5 Bg4 4.h3 Bxf3 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 6 times in my own games. This is my own… | I had this position 6 times in my own games, and this is what I play. It takes the knight on f3. Stockfish says: equal (+0.2). |
| 1.e4 c6 2.Nf3 d5 3.d3 Bg4 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 13 times in my own games. This is my ow… | I had this position 13 times in my own games, and this is what I play. It pins the knight on f3 to the queen. The bishop is out before the pawn chain … |
| 1.e4 c6 2.Nf3 d5 3.d4 dxe4 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 7 times in my own games. This is my own… | I had this position 7 times in my own games, and this is what I play. It takes the pawn on e4. The pawn kicks the knight on f3. Stockfish says: you ar… |
| 1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb3 Nf6 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 76 times in my own games. This is my ow… | I had this position 76 times in my own games, and this is what I play. It develops the knight and keeps an eye on e4 and d5. Stockfish says: you are s… |
| … c6 2.Bc4 d5 3.exd5 cxd5 4.Bb5+ Bd7 5.Bxd7+ Qxd7 6.Nf3 e6 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 6 times in my own games. This is my own… | I had this position 6 times in my own games, and this is what I play. It opens the diagonal for the bishop on f8. Stockfish says: you are slightly bet… |
| 1.e4 c6 2.c4 d5 3.cxd5 cxd5 4.exd5 Nf6 | standard sentence replaced by what the move does | This is the Caro Kann Defense Accelerated Panov Modern Variation. I met this position 15 t… | I had this position 15 times in my own games, and this is what I play. It attacks the pawn on d5, which has no guard. Stockfish says: equal (-0.1). |

## Caro-Kann: 1.e4 c6 (2.f4, 2.Qf3, 2.e5, 2.Qh5, 2.c3, 2.a3, 2.b3)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.f4 d5 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 56 times in my own games. This is my ow… | I had this position 56 times in my own games, and this is what I play. It hits the pawn on e4, which has no guard. Stockfish says: equal (+0.0). |
| 1.e4 c6 2.e5 d5 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 17 times in my own games. This is my ow… | I had this position 17 times in my own games, and this is what I play. It takes its share of the centre. It also opens the diagonal for the bishop on … |
| 1.e4 c6 2.Qf3 d5 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 40 times in my own games. This is my ow… | I had this position 40 times in my own games, and this is what I play. It hits the pawn on e4 and asks the centre a question. Stockfish says: equal (+… |
| 1.e4 c6 2.c3 d5 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 12 times in my own games. This is my ow… | I had this position 12 times in my own games, and this is what I play. It hits the pawn on e4, which has no guard. Stockfish says: equal (-0.3). |
| 1.e4 c6 2.Qh5 d5 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 16 times in my own games. This is my ow… | I had this position 16 times in my own games, and this is what I play. It hits the pawn on e4, which has no guard. Stockfish says: equal (+0.2). |
| 1.e4 c6 2.b3 d5 | standard sentence replaced by what the move does | This is the Caro Kann Defense Euwe Attack. I met this position 5 times in my own games. Th… | I had this position 5 times in my own games, and this is what I play. It hits the pawn on e4, which has no guard. Stockfish says: equal (+0.1). |
| 1.e4 c6 2.a3 d5 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 6 times in my own games. This is my own… | I had this position 6 times in my own games, and this is what I play. It hits the pawn on e4, which has no guard. Stockfish says: equal (-0.0). |

## Caro-Kann: Two Knights: 2.Nc3

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.Nc3 d5 3.exd5 cxd5 4.Nf3 Nf6 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 6 times in my own games. This is my own… | I had this position 6 times in my own games, and this is what I play. It develops the knight and keeps an eye on e4 and d5. Stockfish says: equal (-0.… |
| 1.e4 c6 2.Nc3 d5 3.exd5 cxd5 4.Bb5+ Bd7 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 7 times in my own games. This is my own… | I had this position 7 times in my own games, and this is what I play. It blocks the check and offers a trade. Stockfish says: equal (+0.2). |
| 1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 | 2 texts became one | Our answer, and the one Lakdawala recommends: pin the knight immediately. | Our answer, and the one Lakdawala recommends: pin the knight immediately. |
| 1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 4.h3 Bxf3 5.Qxf3 e6 | 2 texts became one | A comfortable position: our pawns are healthy, White's queen is a bit exposed, and we deve… | A comfortable position: our solid pawn triangle on c6-d5-e6 blunts White's bishop pair - his light-squared bishop especially has little to bite on. Wh… |
| 1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 4.h3 Bxf3 5.Qxf3 e6 6.d4 | shorter or clearer wording | THE MORE AMBITIOUS TEST. In the Speedcourse you met the modest 6.d3 - this is the genuine … | THE MORE AMBITIOUS TEST. 6.d3 is the modest move here. This is the genuine attempt for an edge, and it is at least as common. |
| … 3.Nf3 Bg4 4.h3 Bxf3 5.Qxf3 e6 6.d4 dxe4 7.Qxe4 Nf6 8.Qd3 | chess mistake corrected | The queen sidesteps and keeps an eye on the queenside. Trying to hold the extra pawn with … | Our knight attacked the queen, so she steps aside. Material is even and our position has no weaknesses: ...Be7, castle, and later ...c5. |
| 1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 4.h3 Bxf3 5.Qxf3 e6 6.d3 Nd7 | 2 texts became one | Solid and flexible. Black is fine. TWO MORE SIDELINES WORTH KNOWING: | Solid and flexible. Black is fine. TWO MORE SIDELINES WORTH KNOWING: |
| 1.e4 c6 2.Nc3 d5 3.d4 dxe4 | standard sentence replaced by what the move does | This is the Caro Kann Defense Tartakower Variation. I met this position 26 times in my own… | I had this position 26 times in my own games, and this is what I play. It takes the pawn on e4. Stockfish says: equal (-0.2). |
| 1.e4 c6 2.Nc3 d5 3.e5 Bf5 | standard sentence replaced by what the move does | This is the Caro Kann Defense. I met this position 5 times in my own games. This is my own… | I had this position 5 times in my own games, and this is what I play. The bishop is out before the pawn chain closes behind it. Stockfish says: equal … |

## Caro-Kann: King’s Indian Attack: 2.d3

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.d3 d5 3.exd5 cxd5 | standard sentence replaced by what the move does | This is the Caro Kann Defense Breyer Variation. I met this position 16 times in my own gam… | I had this position 16 times in my own games, and this is what I play. It takes back on d5, toward the centre. Stockfish says: equal (+0.1). |
| 1.e4 c6 2.d3 d5 3.Nd2 e5 | 3 texts became 2 | GRAB THE CENTRE IMMEDIATELY - the single most important idea in this whole lesson. Do not … | THE CORE PRINCIPLE against the King's Indian Attack set-up, wherever you meet it in this repertoire: if White declines to contest the centre, take it … |
| 1.e4 c6 2.d3 d5 3.Nd2 e5 4.Ngf3 Bd6 | text for the maker removed | Covers e5, prepares quick development, and eyes h2 later - the same idea as our bishop on … | Developing actively and preparing quick kingside castling - there is no need for special measures against the King's Indian Attack once Black already … |
| 1.e4 c6 2.d3 d5 3.Nd2 e5 4.Ngf3 Bd6 5.d4 | shorter or clearer wording | WHITE'S MORE TESTING TRY, not covered in the Speedcourse. White opens the centre at once, … | WHITE'S MORE TESTING TRY. White opens the centre at once, trying to prove our bishop is misplaced on d6. |
| 1.e4 c6 2.d3 d5 3.e5 Bf5 | standard sentence replaced by what the move does | This is the Caro Kann Defense Breyer Variation. I met this position 7 times in my own game… | I had this position 7 times in my own games, and this is what I play. The bishop is out before the pawn chain closes behind it. Stockfish says: equal … |

## Colle-Koltanowski: Second-move alternatives: 2...Bf5, 2...Nc6, 2...c5, 2...e6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 d5 2.Nf3 Nc6 3.e3 Bf5 4.Nbd2 | standard sentence replaced by what the move does | This is the Queens Pawn Opening Zukertort Chigorin Variation. I met this position 10 times… | I had this position 10 times in my own games, and this is what I play. It develops the knight and keeps an eye on e4. Stockfish says: you are slightly… |
| 1.d4 d5 2.Nf3 e6 3.e3 Nf6 4.Bd3 | standard sentence replaced by what the move does | This is the Colle System. I met this position 15 times in my own games. This is my own mov… | I had this position 15 times in my own games, and this is what I play. It develops the bishop and keeps an eye on e4. Stockfish says: equal (+0.1). |
| 1.d4 d5 2.Nf3 e6 3.e3 c5 4.c3 | standard sentence replaced by what the move does | This is the Queens Pawn Opening Zukertort Variation. I met this position 7 times in my own… | I had this position 7 times in my own games, and this is what I play. It supports the pawn on d4. Stockfish says: equal (-0.2). |
| 1.d4 d5 2.Nf3 e6 3.e3 c6 4.Bd3 f5 5.c4 Nf6 6.O-O Bd6 7.b3 | 2 texts became one | THE KEY MOVE. Your goal is to trade the dark-squared bishops. WHY IT WORKS: Black's whole … | THE KEY MOVE. Your goal is to trade the dark-squared bishops. WHY IT WORKS: Black's whole attack depends on his dark-squared bishop pointing at h2, an… |
| … d5 2.Nf3 e6 3.e3 c6 4.Bd3 f5 5.c4 Nf6 6.O-O Bd6 7.b3 O-O | 2 texts became one | CRITICAL MOVE-ORDER POINT, and a trap for White. The bishop trade below only works while B… | CRITICAL MOVE-ORDER POINT, and a trap for White. The bishop trade below only works while Black's queen still stands on d8. If Black plays 7...Qe7 firs… |
| … xa3 9.Nxa3 Nbd7 10.cxd5 cxd5 11.Rc1 a6 12.Qc2 Ne4 13.Qc7 | 2 texts became one | White invades on the seventh rank and takes over completely. THE MANOEUVRE TO REMEMBER IN … | White invades on the seventh rank and takes over completely. THE MANOEUVRE TO REMEMBER IN THIS STRUCTURE: when there is no invasion, the knight return… |
| … 5.c4 Nf6 6.O-O Bd6 7.b3 O-O 8.Ba3 Bxa3 9.Nxa3 Qe7 10.Nc2 | shorter or clearer wording | and White simply carries on with the plan | And White simply carries on with the plan. |
| 1.d4 d5 2.Nf3 Bf5 3.c4 e6 4.Qb3 Nc6 5.c5 | 2 texts became one | Block the a3-f8 diagonal and prepare to take on b7 under better circumstances. DO NOT PLAY… | Block the a3-f8 diagonal and prepare to take on b7 under better circumstances. DO NOT PLAY 5.Qxb7? Nb4! and Black gets dangerous activity for the pawn… |
| …  d5 2.Nf3 Bf5 3.c4 e6 4.Qb3 Nc6 5.c5 Rb8 6.Nc3 Nf6 7.Bf4 | 2 texts became one | You have a queenside bind thanks to the c5-pawn. PLAN: b4 and b5, rolling the queenside. I… | You have a queenside bind thanks to the c5-pawn. PLAN: b4 and b5, rolling the queenside. If Black lashes out with ...g5, do not panic - Nd2 is usually… |
| 1.d4 d5 2.Nf3 Bf5 3.c4 Nf6 4.Qb3 | standard sentence replaced by what the move does | This is the Colle System Anti Colle Variation. I met this position 7 times in my own games… | I had this position 7 times in my own games, and this is what I play. It attacks the pawn on b7, which has no guard. It protects the pawn on c4. Stock… |
| 1.d4 d5 2.Nf3 c5 3.dxc5 e6 4.e4 dxe4 5.Qxd8+ Kxd8 6.Ng5 | shorter or clearer wording | and White keeps an edge | And White keeps an edge. |

## Colle-Koltanowski: Early bishop: 3...Bg4 and 3...Bf5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 d5 2.Nf3 Nf6 3.e3 Bg4 | 6 texts became 3 | Black solves the problem piece of the Queen's Gambit family: he develops the bishop before… | The anti-Colle. Black gets his problem bishop out early - a genuinely good idea, and the reason you cannot play on autopilot here. |
| 1.d4 d5 2.Nf3 Nf6 3.e3 Bg4 4.h3 | 3 texts became 2 | Ask the question immediately. Simpler than 4.c4, which allows Black the pleasant gambit li… | Ask the question immediately. Both 4.h3 and 4.c4 are good tries here - this course uses the more forcing 4.h3, which asks Black an immediate question … |
| 1.d4 d5 2.Nf3 Nf6 3.e3 Bg4 4.h3 Bh5 | 2 texts became one | If instead 4...Bxf3 5.Qxf3 you get the two bishops and a pleasant game - that is already a… | If instead 4...Bxf3 5.Qxf3, you get the two bishops and a pleasant game - that is already a small success, and the simplest possible answer if you eve… |
| 1.d4 d5 2.Nf3 Nf6 3.e3 Bg4 4.h3 Bh5 5.g4 | 5 texts became 3 | Committal but correct. The centre is closed, so your king is not in danger, and the bishop… | Bold. It is correct because the centre is closed: with a closed centre, a flank advance carries no risk to your own king. |
| 1.d4 d5 2.Nf3 Nf6 3.e3 Bg4 4.h3 Bh5 5.g4 Bg6 6.Ne5 | 4 texts became 3 | The real point. Next comes h4-h5 and the bishop is trapped or traded on your terms. | The real idea behind your last two moves. It looks like you are simply grabbing the bishop pair and some space - but the point is to target the bishop… |
| 1.d4 d5 2.Nf3 Nf6 3.e3 Bg4 4.h3 Bh5 5.g4 Bg6 6.Ne5 Nfd7 | 4 texts became 3 | The critical defence - Black challenges the knight before you can trap the bishop. | Black's only correct try - he challenges your knight with the f6-knight, not the b8-knight. This exact position was reached in Bogdanovich-Ortmann, Di… |
| … 5 2.Nf3 Nf6 3.e3 Bg4 4.h3 Bh5 5.g4 Bg6 6.Ne5 Nfd7 7.Nxg6 | 2 texts became one | Content yourself with the bishop pair here. WARNING: do not get greedy with 7.h4?! instead… | Content yourself with the bishop pair here. WARNING: do not get greedy with 7.h4?! instead. Black replies 7...Nxe5! 8.dxe5 h5!, and your kingside pawn… |
| … 6 3.e3 Bg4 4.h3 Bh5 5.g4 Bg6 6.Ne5 Nfd7 7.Nxg6 hxg6 8.c4 | 5 texts became 3 | Take the bishop pair and be satisfied. Do NOT continue 7.h4 here, because ...Nxe5 and ...h… | Take the bishop pair and be satisfied. Do NOT continue 7.h4 here, because ...Nxe5 and ...h5 gives Black counterplay. |
| 1.d4 d5 2.Nf3 Nf6 3.e3 Bf5 | 2 texts became one | Solid and increasingly popular. Again the bishop escapes before ...e6. WHY 4.Bd3 ACHIEVES … | Solid and increasingly popular - recommended in John Cox's repertoire book Dealing with d4 Deviations. Again the bishop escapes before ...e6. WHY 4.Bd… |
| 1.d4 d5 2.Nf3 Nf6 3.e3 Bf5 4.c4 | 2 texts became one | The only real try for an advantage. Yes, you are leaving Colle territory and entering Slav… | The critical try. Yes, you are leaving Colle territory and entering Slav waters - but the resulting positions are not heavy theory, and this is object… |
| 1.d4 d5 2.Nf3 Nf6 3.e3 Bf5 4.c4 c6 | note of the other colour removed; text for the maker removed; 5 texts became none (they stood in the wrong course) | THE BISHOP COMES OUT because White has not played Nc3 and there is no compensation on offe… | - |
| 1.d4 d5 2.Nf3 Nf6 3.e3 Bf5 4.c4 c6 5.Nc3 | note of the other colour removed | The critical try, exactly as in the Caro-Kann. | - |
| 1.d4 d5 2.Nf3 Nf6 3.e3 Bf5 4.c4 c6 5.Nc3 e6 | note of the other colour removed | Now ...e6 is fine: the bishop is already outside. | - |
| 1.d4 d5 2.Nf3 Nf6 3.e3 Bf5 4.c4 c6 5.Nc3 e6 6.Nh4 | note of the other colour removed; 7 texts became one | THE KEY MOVE. Chase the bishop and take the bishop pair. Without this, White has nothing. | THE KEY MOVE. Chase the bishop and take the bishop pair. Without this, you have nothing. |
| … .Nf3 Nf6 3.e3 Bf5 4.c4 c6 5.Nc3 e6 6.Nh4 Bg6 7.Nxg6 hxg6 | note of the other colour removed; 4 texts became one | THE STRUCTURE THAT APPEARS IN FOUR DIFFERENT PARTS OF YOUR REPERTOIRE: - here, in the Slav… | You have the bishop pair. Be fair about what Black has: the open h-file, and a pawn on g6 that takes f5 and h5 away from your pieces. So do not hurry … |
| … Nf6 3.e3 Bf5 4.c4 c6 5.Nc3 e6 6.Nh4 Bg6 7.Nxg6 hxg6 8.a3 | 2 texts became one | Topalov's handling from his World Championship match. Flexible: you keep the options of f4… | Topalov's handling from his 2006 World Championship match against Kramnik (reached via a related Slav move order). Flexible: you keep the options of f… |

## Colle-Koltanowski: Main line: the e4 break (9.e4)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 | text for the maker removed; 5 texts became 2 | THIS COURSE IS DIFFERENT FROM THE OTHER THREE. The opening courses tell you WHICH MOVES to… | WELCOME TO THE COLLE. You play almost the same seven moves in every game: d4, Nf3, e3, Bd3, Nbd2, O-O, and c3 when you need it. You set up your pieces… |
| 1.d4 d5 | text for the maker removed | WELCOME TO THE MODEL GAMES ENCYCLOPEDIA FOR YOUR BLACK REPERTOIRE. This course does for yo… | - |
| 1.d4 d5 2.Nf3 Nf6 3.e3 | 7 texts became 2 | YOU ALREADY KNOW THE SETUP. This course is about the part that actually decides games: kno… | This modest pawn move is the whole opening. It opens the diagonal for your light-squared bishop. IMPORTANT: your dark-squared bishop on c1 is now bloc… |
| 1.d4 d5 2.Nf3 Nf6 3.e3 e6 4.Bd3 c5 5.c3 | 2 texts became one | NOW we play c3, because Black attacks d4 and we need to defend it. GOLDEN RULE: play c3 on… | NOW we play c3, because Black attacks d4 and we need to defend it. GOLDEN RULE: play c3 only when Black plays ...c5. If you play c3 too early you wast… |
| … f6 3.e3 e6 4.Bd3 c5 5.c3 Nc6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 | text for the maker removed; 4 texts became one | THE KEY MOVE OF THE WHOLE COURSE. Trade on c5 FIRST, then play e4. WHY? Two reasons: 1. Bl… | THE KEY MOVE OF THE WHOLE COURSE. Trade on c5 FIRST, then play e4. WHY? Two reasons: 1. Black's pressure on your d4-pawn disappears. 2. His bishop lan… |
| … e3 e6 4.Bd3 c5 5.c3 Nc6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 | text for the maker removed; 4 texts became 2 | THE FORK IN THE ROAD. Everything up to here stays exactly as you already know it. Only mov… | THE FORK IN THE ROAD. You have two good moves here. 9.e4 is the classical Koltanowski: direct and attacking. Play it when your opponent is unknown or … |
| …  4.Bd3 c5 5.c3 Nc6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.e4 | text for the maker removed; 7 texts became one | Lessons 01-03: where 9.e4 runs out of steam. | THE BREAK. Everything you did was preparation for this one move. The centre opens, your bishop on d3 comes alive, and the attack begins. |
| …  8.dxc5 Bxc5 9.e4 dxe4 10.Nxe4 Nxe4 11.Bxe4 Qxd1 12.Rxd1 | 3 texts became 2 | Queens are off and beginners often think this means a draw. It does not - you are clearly … | Queens are off and beginners often think this means a draw. It does not - you are clearly better. YOUR THREE ADVANTAGES: 1. Better development. 2. The… |
| … e4 10.Nxe4 Nxe4 11.Bxe4 Qxd1 12.Rxd1 Rd8 13.Bf4 f6 14.b4 | 2 texts became one | Gain space and prepare Bd6. | Gain space and prepare Bd6. |
| … Nxe4 11.Bxe4 Qxd1 12.Rxd1 Rd8 13.Bf4 f6 14.b4 Bb6 15.Bd6 | 2 texts became one | Occupying the key square. Black's rook and bishop are both awkward. | Occupying the key square. Black's rook and bishop are both awkward. |
| … d3 c5 5.c3 Nc6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.e4 Qc7 | text for the maker removed; 3 texts became 2 | Black's most natural move. He defends and prepares to play ...e5 himself. | Black's most natural move. He defends c7 and prevents you from playing e5 with tempo, since e5 no longer hits a piece. Palliser calls this Black's mai… |
| … .c3 Nc6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.e4 Qc7 10.Qe2 | shorter or clearer wording | Why e2 and not c2? On e2 the queen supports e4-e5, connects the rooks, and can swing to th… | Why e2 and not c2? On e2 the queen supports e4-e5, connects the rooks, and can swing to the kingside via e4 or h5 later. It also avoids the ...Nb4 tem… |
| … Nc6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.e4 Qc7 10.Qe2 Re8 | shorter or clearer wording | Black overprotects e6 and prepares ...Bf8, a solid defensive formation. | A common inaccuracy - Lasker himself played it in 1936 - and one that underestimates your kingside chances. Black overprotects e6 and prepares ...Bf8,… |
| … O-O O-O 8.dxc5 Bxc5 9.e4 Qc7 10.Qe2 Re8 11.e5 Nd7 12.Nb3 | 4 texts became 2 | Small move, three purposes: it hits c5, it clears d2 for the bishop, and the knight heads … | Chase away the annoying bishop on c5. Small move, big idea: it clears the way for your other pieces and gains time. Do not rush Re1 yet - keeping this… |
| … 5 Bxc5 9.e4 Qc7 10.Qe2 Re8 11.e5 Nd7 12.Nb3 Bf8 13.Bxh7+ | 4 texts became 2 | It still works, because Black's knight left f6 and his pieces are on the wrong side. | THE GREEK GIFT. This is the sacrifice you came here for. Learn this pattern - it wins games at every level. WHY IT WORKS HERE (check these three thing… |
| … 0.Qe2 Re8 11.e5 Nd7 12.Nb3 Bf8 13.Bxh7+ Kxh7 14.Ng5+ Kg6 | 2 texts became one | The only move. If 14...Kg8 15.Qh5 and mate follows quickly. | The only real try. If 14...Kg8, White wins quickly with 15.Qh5 followed by Qxf7+ and mate soon after - Black's king has nowhere safe to hide. |
| … Re8 11.e5 Nd7 12.Nb3 Bf8 13.Bxh7+ Kxh7 14.Ng5+ Kg6 15.f4 | 4 texts became 2 | The quiet follow-up that most club players miss. You are not forcing mate - you are adding… | The quiet follow-up that most club players miss. You are not forcing mate - you are adding attackers while his king sits in the open. This is the poin… |
| … .Bxh7+ Kxh7 14.Ng5+ Kg6 15.f4 Ndxe5 16.fxe5 Qxe5 17.Qd3+ | shorter or clearer wording | wins the queen | Wins the queen. |
| … Bf8 13.Bxh7+ Kxh7 14.Ng5+ Kg6 15.f4 f5 16.Qf3 Nf6 17.Qg3 | honest note: Stockfish knows a stronger move | - | Stronger here: 17.Qh3, with a winning attack (about +2). After 17.Qg3 Black has 17...Nh5, and most of the advantage is gone. |
| … 7.Qg3 Nh5 18.Nxe6+ Nxg3 19.Nxc7 Re7 20.Nxa8 Nxf1 21.Kxf1 | chess mistake corrected | White has won material and the game. You do not need to memorise this far - just remember … | You do not need to memorise this far. Remember the pattern: e5, Nb3, Bxh7+, Ng5+, and bring the queen. One honest detail: 17.Qh3 is stronger than 17.Q… |
| … Nc6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.e4 Qc7 10.Qe2 Bd6 | 2 texts became one | Black steps back to stop e4-e5 for good. | Black steps back to stop e4-e5 for good - on ChessBase's database this is actually Black's single most popular try at move ten, even though the modern… |
| … d5 15.Nf3 Nxf3+ 16.Qxf3 Be6 17.Be3 Rad8 18.Bc2 b5 19.Bd4 | 2 texts became one | THE BLOCKADE. Put a piece in front of the isolated pawn - it cannot advance, and it needs … | THE BLOCKADE. Put a piece in front of the isolated pawn - it cannot advance, and it needs constant defence. STANDARD PLAN AGAINST AN ISOLATED PAWN: 1.… |
| …  25.Qg5+ Kh7 26.Rd4 Bh2+ 27.Kh1 Qf4 28.Rxf4 Bxf4 29.Qxf4 | 2 texts became one | White wins. LESSON: even in "quiet" positions the b1-h7 diagonal stays alive. Keep that bi… | White wins. LESSON: even in "quiet" positions the b1-h7 diagonal stays alive. Keep that bishop. |
| … Nc6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.e4 Qc7 10.Qe2 Ne5 | 4 texts became 2 | A creative equalising attempt: Black trades the attacker before it arrives. | Creative and sound: Black trades off the attackers before they arrive. But even the early exchanges help you too, by freeing your game. |
| …  Qc7 10.Qe2 Ne5 11.Nxe5 Qxe5 12.Nf3 Qh5 13.e5 Nd7 14.Be3 | 4 texts became one | The precise move. Trade the dark-squared bishops and aim for good knight versus bad bishop… | THE PRECISE MOVE. Trade the dark-squared bishops. WHY THIS MATTERS: after the trade you get the classic good-knight-versus-bad-bishop structure. Black… |
| …  Ne5 11.Nxe5 Qxe5 12.Nf3 Qh5 13.e5 Nd7 14.Be3 Be7 15.Bd4 | 3 texts became 2 | The bishop dominates from d4, supported by the pawn on e5. YOUR PLAN: Rfe1 and Rad1, press… | The bishop redeploys to its best square, supported by the pawn on e5, rather than staying on e3 just because it arrived there first. |
| …  Qh5 13.e5 Nd7 14.Be3 Be7 15.Bd4 f6 16.exf6 Nxf6 17.Rae1 | text for the maker removed; 2 texts became one | A small edge and a very clear plan: pressure e6, use the e5-square, and keep Black passive… | A small edge and a very clear long-term plan: pressure e6, use the e5-square, and keep Black passive. WORTH KNOWING: the value of this line is not the… |
| …  Nc6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.e4 Qc7 10.Qe2 h6 | text for the maker removed; 7 texts became 3 | THE BEST DEFENCE, and what every well-prepared opponent plays. It takes g5 away from your … | THE POINT OF THIS GAME: Black spends a tempo to rule out any future Greek gift on h7. It is a completely reasonable idea and you will meet it often - … |
| … Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.e4 Qc7 10.Qe2 h6 11.Bc2 | 7 texts became 2 | FIRST THE WARNING, because this is where club players and even strong players go wrong. | Step aside and keep the bishop pointing at h7 down the same diagonal. This waiting move is the key idea behind meeting 10...h6: it keeps c2 clear for … |
| … .O-O O-O 8.dxc5 Bxc5 9.e4 Qc7 10.Qe2 h6 11.Bc2 Bb6 12.a4 | text for the maker removed; 2 texts became one | Seizing space and continuing the waiting game - but objectively this rare try does not lea… | Seizing space and waiting. Objectively this rare try does not lead anywhere: the much stronger move is 12.Kh1! Study this line as a warning of what dr… |
| … .e4 Qc7 10.Qe2 h6 11.Bc2 Rd8 12.e5 Ng4 13.Nb3 Bb6 14.Bf4 | 2 texts became one | Defends e5 and finally develops the problem bishop. | Develop and protect the e5-pawn. Notice how your last bishop finally came out - the one that was blocked in on move 3. |
| … .Qe2 h6 11.Bc2 Rd8 12.e5 Ng4 13.Nb3 Bb6 14.Bf4 f6 15.Qd3 | 3 texts became 2 | Queen and bishop line up on b1-h7. Even without a sacrifice, Black must watch that diagona… | There it is: queen and bishop aiming at h7 together, exactly the battery that 11.Bc2 was preparing. Even without a sacrifice, this pressure is unpleas… |
| …  Bb6 14.Bf4 f6 15.Qd3 f5 16.h3 Ngxe5 17.Nxe5 Nxe5 18.Qg3 | shorter or clearer wording | the pin costs material | The pin costs material. |
| … Bd3 c5 5.c3 Nc6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.e4 e5 | 2 texts became one | Ambitious: Black builds a big centre. But he weakens d5 permanently. | Ambitious: Black builds a big centre in the style Colle himself faced from Rubinstein in 1926. But he weakens d5 permanently, and that one square deci… |
| … O O-O 8.dxc5 Bxc5 9.e4 e5 10.exd5 Nxd5 11.Ne4 Be7 12.Ng3 | shorter or clearer wording | and White has comfortable pressure | And White has comfortable pressure. |
| … d2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.e4 e5 10.exd5 Qxd5 11.Qc2 | 2 texts became one | Defends the bishop and points at h7. | Defends the bishop and points at h7. This queen move, first played by Colle against Rubinstein, is still the trickiest way to meet 9...e5. |
| … xf3 13.gxf3 Kh8 14.c4 Qd7 15.Nxc5 Qh3 16.Bf5 Qxf3 17.Qd3 | 2 texts became one | Black is a piece down. THE LESSON: an early ...e5 gives Black a nice-looking centre and a … | Black is a piece down - this exact sequence has occurred in real games (Narciso Dublan-Barczay, Budapest 2001) and White wins material every time. THE… |
| … 3 Nc6 6.Nbd2 Bd6 7.O-O O-O 8.e4 cxd4 9.cxd4 dxe4 10.Nxe4 | text for the maker removed | White is fine here but has nothing special - and this is the BEST case. Compare it to Less… | White is fine here but has nothing special - and this is the BEST case. Compare it with the main line, where you were mating. MISTAKE 2: TRADING YOUR … |

## Colle-Koltanowski: The Phoenix: 9.b4

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| …  4.Bd3 c5 5.c3 Nc6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.b4 | 6 texts became 3 | THE PHOENIX. Instead of breaking in the centre, you gain queenside space and kick the bish… | THE PHOENIX. Instead of breaking in the centre, you gain queenside space and kick the bishop. WHAT YOU GET: 1. Queenside territory and the b4-b5 resou… |
| … .c3 Nc6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.b4 Bd6 10.Bb2 | 2 texts became one | DEVELOP OR STABILISE? Both 10.Bb2 and 10.a3 are fully playable and it comes down to taste.… | DEVELOP OR STABILISE? Both 10.Bb2 and 10.a3 are fully playable and it comes down to taste - Lakdawala himself admits he has not fully decided. 10.Bb2 … |
| … 2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.b4 Bd6 10.Bb2 e5 11.e4 Bg4 | 2 texts became one | Logical: Black pins the knight and keeps the central tension instead of releasing it. | Logical: Black pins the knight and keeps the central tension instead of releasing it with an immediate exchange. |
| … 4 Bd6 10.Bb2 e5 11.e4 Bg4 12.exd5 Nxd5 13.Nc4 Bc7 14.Be4 | 2 texts became one | The key move. The bishop takes the strong central square, hits d5 and h7, and prepares to … | The key move, from A.Najjar-A.Kassis, Lebanon Championship, Beirut 2001. The bishop takes the strong central square, hits d5 and h7, and prepares to t… |
| … 6 10.Bb2 e5 11.e4 Bg4 12.exd5 Nxd5 13.Nc4 Bc7 14.Be4 Nf4 | 2 texts became one | Available precisely because your bishop went to b2 rather than staying flexible - remember… | Available precisely because your bishop went to b2 rather than staying flexible on a3 - remember this when choosing between 10.Bb2 and 10.a3. If you d… |
| … Nf4 15.Qxd8 Rfxd8 16.Bxc6 bxc6 17.Ncxe5 Bxf3 18.Nxf3 Nd3 | text for the maker removed; 2 texts became one | Black has some compensation for the pawn. PRACTICAL VERDICT: given the choice, take the ex… | Black has some genuine compensation for the pawn - active knight, the bishop pair conceded but a lively position. PRACTICAL VERDICT: given the choice,… |
| … c5 9.b4 Bd6 10.Bb2 e5 11.e4 dxe4 12.Nxe4 Nxe4 13.Bxe4 f5 | 3 texts became 2 | A very common practical try - and a mistake. Black looks like he is seizing the initiative… | A very common practical try - and a genuine mistake. Black looks like he is seizing the initiative, but he cannot hold this centre together. This is t… |
| … 4 f5 14.Bd5+ Kh8 15.b5 Ne7 16.c4 Nxd5 17.Qxd5 e4 18.Rfd1 | 2 texts became one | White grabs the initiative. The e4-pawn is weak, Black's king is airy, and every white pie… | White grabs the initiative. The e4-pawn is weak, Black's king is airy, and every white piece has a job. This exact game (A.Miltner-R.Appel, German Lea… |
| …  12.Nxe4 Nxe4 13.Bxe4 f5 14.Bd5+ Kh8 15.b5 Ne7 16.c4 Ng6 | text for the maker removed | The move actually played in the source game - and a further inaccuracy. | The move played in the game, and a further inaccuracy. |
| … 6 17.h4 Nxh4 18.Nxe5 Qg5 19.f4 Bc5+ 20.Bd4 Bxd4+ 21.Qxd4 | 2 texts became one | As if by magic, Black is busted - White's powerfully centralised forces rule and Black can… | As if by magic, Black is busted - White's powerfully centralised forces rule and Black can barely move. |
| … 5 9.b4 Bd6 10.Bb2 e5 11.e4 dxe4 12.Nxe4 Nxe4 13.Bxe4 Be6 | text for the maker removed; 3 texts became 2 | The restrained and correct move - see Lesson 05 for the greedy 13...f5. | This time Black plays the solid try rather than the overextending 13...f5?!: objectively Black's best response to the whole 9.b4 plan. |
| … dxe4 12.Nxe4 Nxe4 13.Bxe4 Be6 14.Re1 Rc8 15.a3 h6 16.Qe2 | 3 texts became 2 | YOUR PLAN, IN ONE SENTENCE: play c3-c4, activate the queenside majority, and stop Black fr… | YOUR PLAN, IN ONE SENTENCE: play c3-c4, activate the queenside majority, and stop Black from rolling his kingside majority. Note the standing threat o… |
| … xe4 Be6 14.Re1 Rc8 15.a3 h6 16.Qe2 Re8 17.Rac1 Qc7 18.c4 | 3 texts became 2 | Achieved. Compare the two majorities: yours already threatens c5 and b5 undermining e5, wh… | Achieved. Compare the two majorities: yours already threatens c5 and b5 undermining e5, while Black's kingside majority is frozen. THIS IS THE WHOLE P… |
| … 1 Qc7 18.c4 Nd4 19.Bxd4 exd4 20.c5 Bf4 21.Rcd1 f5 22.Bc2 | 2 texts became one | More accurate than 22.Bd3. Next comes Qd3 and Bxf3, leaving Black with a clearly inferior … | The improvement over the game's actual 22.Bd3?!. Next comes Qd3 and Bxf3, leaving Black with a clearly inferior opposite-coloured bishop. |
| … exd4 20.c5 Bf4 21.Rcd1 f5 22.Bc2 Bd5 23.Qd3 Bxf3 24.Qxf3 | 2 texts became one | White holds a pleasant edge. KEY ENDGAME INSIGHT: opposite-coloured bishops do NOT mean a … | White holds a pleasant edge - this exact position, reached from T.Hillarp Persson-L.Karlsson, Swedish Championship, Gothenburg 2006 (though improving … |

## Colle-Koltanowski: The ...Nbd7 set-up: 5...Nbd7

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 d5 2.Nf3 Nf6 3.e3 e6 4.Bd3 c5 5.c3 Nbd7 | text for the maker removed; 5 texts became 3 | Black's second main system. Compared with ...Nc6: PLUS for Black: c5 is defended an extra … | Black's other main setup: the knight goes to d7 instead of c6. ONE THING CHANGES FOR YOU: do NOT play dxc5 here. Instead play Re1. Why? From d7 the kn… |
| 1.d4 d5 2.Nf3 Nf6 3.e3 e6 4.Bd3 c5 5.c3 Nbd7 6.Nbd2 Be7 | 3 texts became one | A modest but annoying move. The bishop on e7 does not block the e-file and does not stand … | A modest but annoying move. The bishop on e7 does not block the e-file and does not stand on the b8-h2 diagonal, so your e4 break gains much less than… |
| … f6 3.e3 e6 4.Bd3 c5 5.c3 Nbd7 6.Nbd2 Be7 7.O-O O-O 8.Ne5 | 3 texts became 2 | PLAN B. Occupy the outpost and support it with f4. | PLAN B. Note that White is playing a strong opponent - Silman is a well-known author and teacher - and does not force matters. |
| … Nbd7 6.Nbd2 Be7 7.O-O O-O 8.Ne5 Nxe5 9.dxe5 Nd7 10.f4 f5 | 2 texts became one | Black's standard freeing try. | A near-forced structural decision, just as in a real French Defence - without it, White's space and attacking chances on the kingside simply grow unop… |
| … bd2 Be7 7.O-O O-O 8.Ne5 Nxe5 9.dxe5 Nd7 10.f4 f5 11.exf6 | 2 texts became one | ESSENTIAL. White has tried a host of alternatives here, but they are all inferior - when B… | ESSENTIAL. White has tried a host of alternatives here, but they are all inferior - when Black plays ...f5, you must always be ready to take en passan… |
| … O-O 8.Ne5 Nxe5 9.dxe5 Nd7 10.f4 f5 11.exf6 Nxf6 12.e4 c4 | shorter or clearer wording | Preparing counterplay with ...Nc5 - probably Black's best practical try. | A thematic pawn sacrifice-in-spirit: Black hands over the d4-square in exchange for activating his own game via c5 and, more importantly, the g4-squar… |
| … e5 Nxe5 9.dxe5 Nd7 10.f4 f5 11.exf6 Nxf6 12.e4 c4 13.Be2 | 3 texts became 2 | The right retreat - simpler and better than Bc2. From e2 the bishop can go to g4 or f3, hi… | The right retreat - simpler and better than Bc2. From e2 the bishop can go to g4 or f3, hitting e6 and d5. Theory rates this position as a small but g… |
| … 2.e4 c4 13.Be2 b5 14.e5 Nd7 15.Nf3 Nc5 16.Nd4 Bd7 17.Be3 | 2 texts became one | Your plan is clear: prepare f5 and break open the kingside. Black plays on the queenside w… | Your plan is clear: prepare f5 and break open the kingside. Black plays on the queenside with ...b4 and ...a5. RACE POSITION: whoever gets there first… |
| … f6 3.e3 e6 4.Bd3 c5 5.c3 Nbd7 6.Nbd2 Bd6 7.O-O O-O 8.Re1 | text for the maker removed; 6 texts became 3 | NO dxc5 HERE. Memorise the rule: - knight on c6 → dxc5 then e4 - knight on d7 → Re1 then e… | The rook supports e3-e4 in advance, so that after the central exchanges White's rook - not just his queen and bishop - joins the attack. |
| … 3.e3 e6 4.Bd3 c5 5.c3 Nbd7 6.Nbd2 Bd6 7.O-O O-O 8.Re1 e5 | 4 texts became 3 | Black grabs the centre before you are ready. Punish it by opening lines immediately. | Black grabs the centre before you are ready. Punish it by opening lines immediately - this loosening try is even worse than it looks. |
| … .c3 Nbd7 6.Nbd2 Bd6 7.O-O O-O 8.Re1 e5 9.e4 cxd4 10.cxd4 | 2 texts became one | And you are back in a familiar Colle structure. WHY MOVE ORDERS MATTER AT YOUR LEVEL: 1. T… | And you are back in a familiar Colle structure. WHY MOVE ORDERS MATTER AT YOUR LEVEL: 1. They let you steer opponents into positions you know. 2. They… |
| …  8.Re1 e5 9.e4 cxd4 10.cxd4 dxe4 11.Nxe4 Nxe4 12.Rxe4 f5 | 2 texts became one | Natural - and it fatally loosens his king. | Natural - and it fatally loosens his king. The alternative 12...exd4 13.Rxd4 is not pleasant for Black either, but the text is worse still. |
| … 4 10.cxd4 dxe4 11.Nxe4 Nxe4 12.Rxe4 f5 13.Rh4 Be7 14.Rh3 | 2 texts became one | The rook keeps swinging. Now it eyes h7 from a safe square. | The rook keeps swinging. Now it eyes h7 from a safe square, and the threat is simply Bc4+ followed by Nxe5. |
| … h8 16.Ne5 Qe8 17.Bf7 Rxf7 18.Ng6+ Kg8 19.Rxh7 Rf8 20.Qh5 | 2 texts became one | Mate follows. PATTERN TO STORE: Rh3, Bc4+, Ne5, Bf7! - a standard finish when Black's king… | Mate follows. This finish is not a construction - it is the exact game R.Piantoni-F.Popa, Verona 2002, and White's opponent walked into the identical … |
| … -O 8.Re1 Qc7 9.e4 cxd4 10.cxd4 dxe4 11.Nxe4 Nxe4 12.Rxe4 | 6 texts became 3 | TAKE WITH THE ROOK. This is why Re1 was played. If you recapture with the bishop you get a… | THE ROOK RECAPTURE. This is the whole reason Re1 was played on move eight. Ask yourself why it is better than 12.Bxe4. Answer: the bishop on e4 has no… |
| … 7 9.e4 cxd4 10.cxd4 dxe4 11.Nxe4 Nxe4 12.Rxe4 Nf6 13.Rh4 | 5 texts became 2 | The rook lift. It attacks h7 together with the bishop on d3. Note how natural Black's move… | The rook lift. It attacks h7 together with the bishop on d3. Note how natural Black's moves have been - and he is already in danger. |
| … xe4 11.Nxe4 Nxe4 12.Rxe4 Nf6 13.Rh4 Be7 14.Bf4 Qa5 15.a3 | honest note: Stockfish knows a stronger move | - | Stronger here: 15.Be5. It wants to take on f6, the last guard of h7. Stockfish gives White more than +3 there, and about +1 after 15.a3. |

## Colle-Koltanowski: Passive play: 4...Be7

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … 5 2.Nf3 Nf6 3.e3 e6 4.Bd3 Be7 5.O-O O-O 6.Nbd2 Nbd7 7.e4 | 3 texts became one | PUNISH IT IMMEDIATELY. Because Black never played ...c5, nothing attacks your d4-pawn, so … | PUNISH IT IMMEDIATELY. Because Black never played ...c5, nothing attacks your d4-pawn, so you do not need c3 at all. This is the biggest practical tip… |
| … c5 12.Bg5 Be7 13.Qe2 Qc7 14.Rad1 Rd8 15.Ne5 Bd7 16.Bxh7+ | text for the maker removed; 2 texts became one | There it is again. Same sacrifice, different move order. | There it is again. Same sacrifice, different move order: this pattern keeps appearing across the whole opening. |

## Colle-Koltanowski: Queenside fianchetto: 4...b6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 d5 2.Nf3 Nf6 3.e3 e6 4.Bd3 b6 | 3 texts became 2 | The most testing way to meet the Colle. Black fights for e4 with a piece rather than a paw… | The most testing way to meet the Colle. Black fights for e4 with a piece rather than a pawn, so your main break is blunted before it starts. |
| 1.d4 d5 2.Nf3 Nf6 3.e3 e6 4.Bd3 b6 5.O-O Bb7 6.Ne5 | 4 texts became 2 | Yusupov's treatment and the most unpleasant for Black. Straight to plan B. | PLAN B: THE STONEWALL. Put the knight on the strong e5-square and back it up with f4. Instead of breaking in the centre, you attack directly on the ki… |
| … 3 e6 4.Bd3 b6 5.O-O Bb7 6.Ne5 Bd6 7.Nd2 O-O 8.f4 c5 9.c3 | text for the maker removed | Now that Black has challenged d4 with ...c5, add the support - the same golden rule from L… | Now that Black has challenged d4 with ...c5, add the support. The golden rule: play c3 only when d4 is attacked. |
| … 6 5.O-O Bb7 6.Ne5 Bd6 7.Nd2 O-O 8.f4 c5 9.c3 Ba6 10.Bxa6 | text for the maker removed | TAKE IT HERE. This looks like it breaks the golden rule from Lesson 7 about never trading … | TAKE IT HERE. This looks like it breaks the golden rule about never trading this bishop - but look closer before you refuse the trade out of habit. Be… |

## Colle-Koltanowski: Colle System: 1...d5 2.Nf3 Nf6 3.e3 Nc6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 d5 2.Nf3 Nf6 3.e3 Nc6 4.c4 | standard sentence replaced by what the move does | This is the Colle System. I met this position 7 times in my own games. This is Stockfish's… | I had this position 7 times in my own games. This is Stockfish's first choice. It hits the pawn on d5 and asks the centre a question. It says: you are… |

## Colle-Koltanowski: Other third moves: 3...c5, 3...g6, 3...c6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 d5 2.Nf3 Nf6 3.e3 c5 | 2 texts became one | Active and awkward. Black strikes before you have set anything up. | Active and awkward. Black strikes before you have set anything up - this is a genuinely challenging response, and one which White has often met too ti… |
| … 4 bxc5 11.b5 Bd6 12.Bb2 O-O 13.Nbd2 Qc7 14.O-O c4 15.Qc2 | 2 texts became one | Unbalanced and very playable. Your plan is a5-a6 and rolling the pawns; watch out for Blac… | Unbalanced and very playable - this exact structure has been fought out at a high level (F.Christenson-I.Yakovich, Bergen 2002, among others). Your pl… |
| 1.d4 d5 2.Nf3 Nf6 3.e3 g6 | 2 texts became one | The fianchetto takes the sting out of your Bd3. There are three decent replies; this cours… | The fianchetto takes the sting out of your Bd3. There are several decent replies; this course gives the simplest - stay in Colle territory. |
| … d2 c5 7.c3 Nbd7 8.Re1 Re8 9.e4 dxe4 10.Nxe4 cxd4 11.Nxd4 | 2 texts became one | RECAPTURE WITH THE KNIGHT, not the pawn. With 11.cxd4 you get a dull isolated pawn and no … | RECAPTURE WITH THE KNIGHT, not the pawn. With 11.cxd4 you get a dull, symmetrical-feeling IQP position where you lack any attacking chances and d4 bec… |
| 1.d4 d5 2.Nf3 Nf6 3.e3 c6 4.c4 | note of the other colour removed; 4 texts became none (they stood in the wrong course) | White has NOT committed the knight to c3. That single detail changes our whole approach. | - |
| … Nbd2 Nbd7 6.Bd3 Bd6 7.O-O O-O 8.e4 e5 9.cxd5 cxd5 10.Re1 | 2 texts became one | And you are back in a familiar Colle structure. WHY MOVE ORDERS MATTER AT YOUR LEVEL: 1. T… | And you are back in a familiar Colle structure. WHY MOVE ORDERS MATTER AT YOUR LEVEL: 1. They let you steer opponents into positions you know. 2. They… |

## Colle-Koltanowski: 1...d5 2.Nf3 (2...c6, 2...Bg4)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 d5 2.Nf3 Bg4 3.c4 | standard sentence replaced by what the move does | This is the Queens Pawn Opening Anti Torre Attack. I met this position 5 times in my own g… | I had this position 5 times in my own games, and this is what I play. It hits the pawn on d5 and asks the centre a question. Stockfish says: you are s… |
| 1.d4 d5 2.Nf3 c6 3.e3 | standard sentence replaced by what the move does | This is the Colle System. I met this position 13 times in my own games. This is my own mov… | I had this position 13 times in my own games, and this is what I play. It opens the diagonal for the bishop on f1. Stockfish says: equal (+0.1). |

## Colle-Koltanowski: 1.d4 (1...c5, 1...c6, 1...g6, 1...d6, 1...f5, 1...b6)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 g6 2.e4 | standard sentence replaced by what the move does | This is the Modern Defense. I met this position 14 times in my own games. This is my own m… | I had this position 14 times in my own games, and this is what I play. It takes its share of the centre. It also opens the diagonal for the bishop on … |
| 1.d4 d6 2.Nf3 | standard sentence replaced by what the move does | This is the Queens Pawn Opening Tartakower Variation. I met this position 11 times in my o… | I had this position 11 times in my own games, and this is what I play. It develops the knight and keeps an eye on d4 and e5. Stockfish says: you are s… |
| 1.d4 c5 2.d5 | standard sentence replaced by what the move does | This is the Old Benoni Defense. I met this position 17 times in my own games. This is Stoc… | I had this position 17 times in my own games. This is Stockfish's first choice. It steps past the pawn and takes space. It says: you are slightly bett… |
| 1.d4 c6 2.Nf3 | standard sentence replaced by what the move does | This is the Queens Pawn Opening Zukertort Variation. I met this position 14 times in my ow… | I had this position 14 times in my own games, and this is what I play. It develops the knight and keeps an eye on d4 and e5. Stockfish says: equal (+0… |
| 1.d4 f5 2.Nf3 | standard sentence replaced by what the move does | This is the Dutch Defense. I met this position 10 times in my own games. This is my own mo… | I had this position 10 times in my own games, and this is what I play. It develops the knight and keeps an eye on d4 and e5. Stockfish says: you are s… |
| 1.d4 b6 2.e4 | standard sentence replaced by what the move does | This is the Owens Defense. I met this position 7 times in my own games. This is my own mov… | I had this position 7 times in my own games, and this is what I play. It takes its share of the centre. It also opens the diagonal for the bishop on f… |

## Colle-Koltanowski: 1...Nf6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 Nf6 | text for the maker removed | SECTION D, the Advanced-level weapon from Cursus 3: 9.b4, nicknamed the Phoenix. THE CORE … | Black does not show his hand yet. You do not need to know it: 2.Nf3, 3.e3 and 4.Bd3, the same set-up as always. Most games come back to the positions … |
| 1.d4 Nf6 2.Nf3 g6 3.Nbd2 | standard sentence replaced by what the move does | This is the Indian Game Knights Variation East Indian Defense. I met this position 15 time… | I had this position 15 times in my own games, and this is what I play. It develops the knight and keeps an eye on e4. Stockfish says: equal (+0.0). |
| 1.d4 Nf6 2.Nf3 d5 3.e3 | standard sentence replaced by what the move does | This is the Colle System. I met this position 12 times in my own games. This is my own mov… | I had this position 12 times in my own games, and this is what I play. It opens the diagonal for the bishop on f1. Stockfish says: equal (+0.1). |
| … e3 c5 4.Bd3 Nc6 5.O-O d5 6.c3 Bd6 7.dxc5 Bxc5 8.Nbd2 O-O | text for the maker removed; 4 texts became 2 | THE FORK IN THE ROAD. Everything up to here stays exactly as you already know it. Only mov… | THE FORK IN THE ROAD. You have two good moves here. 9.e4 is the classical Koltanowski: direct and attacking. Play it when your opponent is unknown or … |
| 1.d4 Nf6 2.Nf3 d6 3.e3 | standard sentence replaced by what the move does | This is the Indian Game Tartakower Defense. I met this position 8 times in my own games. T… | I had this position 8 times in my own games, and this is what I play. It opens the diagonal for the bishop on f1. Stockfish says: you are slightly bet… |

## Colle-Koltanowski: Queens Pawn Horwitz: 1...e6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 e6 2.Nf3 | standard sentence replaced by what the move does | This is the Queens Pawn Opening Horwitz Defense. I met this position 35 times in my own ga… | I had this position 35 times in my own games, and this is what I play. It develops the knight and keeps an eye on d4 and e5. Stockfish says: equal (+0… |

## Colle-Koltanowski: Englund Gambit: 1...e5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 e5 2.dxe5 | standard sentence replaced by what the move does | MSPC. M: 1...e5 attacks nothing; it offers a pawn so that Black's pieces get open lines. S… | MSPC. M: 1...e5 attacks nothing; it offers a pawn so that Black's pieces get open lines. S: nothing is developed yet, so a free pawn counts as long as… |

## Semi-Slav: 2.c4 d5 3.Nc3 Nf6 (4.Bg5, 4.Bf4, 4.e3)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 c6 2.c4 d5 3.Nc3 Nf6 4.Bg5 dxc4 | standard sentence replaced by what the move does | This is the Queens Gambit Declined Modern Variation. I met this position 18 times in my ow… | I had this position 18 times in my own games. This is Stockfish's first choice. It takes the pawn on c4. It says: you are slightly better (+0.5). |
| 1.d4 c6 2.c4 d5 3.Nc3 Nf6 4.e3 e6 | standard sentence replaced by what the move does | This is the Slav Defense. I met this position 5 times in my own games. This is my own move… | I had this position 5 times in my own games, and this is what I play. It supports the pawn on d5. Stockfish says: equal (-0.2). |
| 1.d4 c6 2.c4 d5 3.Nc3 Nf6 4.Bf4 dxc4 | standard sentence replaced by what the move does | This is the Queens Pawn Opening Accelerated London System. I met this position 10 times in… | I had this position 10 times in my own games. This is Stockfish's first choice. It takes the pawn on c4. It says: you are slightly better (+0.5). |

## Semi-Slav: Semi Slav Anti Meran Anti Moscow Gambit: 2.c4 d5 3.Nc3 Nf6 4.Nf3 e6 5.Bg5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 c6 2.c4 d5 3.Nc3 Nf6 4.Nf3 e6 5.Bg5 h6 | standard sentence replaced by what the move does | This is the Semi Slav Defense Anti Meran Anti Moscow Gambit. I met this position 10 times … | I had this position 10 times in my own games, and this is what I play. The pawn kicks the bishop on g5. Stockfish says: equal (-0.2). |

## Semi-Slav: Anti-Moscow: 6.Bh4

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bh4 | text for the maker removed; 7 texts became 2 | THE UPGRADE YOU WERE PROMISED IN THE EARLIER COURSES. In the Speedcourse and Intermediate … | WATCH OUT. This looks like a quiet retreat. It is not. White is offering a pawn: after 6...dxc4 7.e4 g5 8.Bg3 b5 we reach one of the sharpest gambits … |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bh4 Be7 | text for the maker removed; 4 texts became one | WE DECLINE, and this remains our choice at this level. BE CLEAR WITH YOURSELF ABOUT WHAT T… | WE DECLINE, and simply develop. What we get is a normal Queen's Gambit type of position: solid, familiar, and nothing to memorise. BE CLEAR WITH YOURS… |
| … Be7 7.e3 O-O 8.Bd3 dxc4 9.Bxc4 Nbd7 10.O-O b6 11.Qe2 Bb7 | 2 texts became one | A comfortable game with a clear plan: ...c5 at the right moment. WHEN TO UPGRADE: if you s… | A comfortable game with a clear plan: ...c5 at the right moment. WHEN TO LEARN MORE: if you start meeting 6.Bh4 regularly and feel White is getting an… |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bh4 dxc4 | 2 texts became one | We take the pawn. | We take the pawn. Declining with 6...Be7 is always available and always sound; this is what you add once you are ready for sharper, more theoretical p… |
| …  3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bh4 dxc4 7.e4 g5 8.Bg3 b5 | shorter or clearer wording | THE TABIYA OF THE MOSCOW GAMBIT. Lakdawala calls this easily the scariest chapter in his b… | THE TABIYA OF THE GAMBIT. Look at what both sides have: WHAT WE HAVE: an extra pawn, a big queenside pawn mass, and the two bishops in prospect. WHAT … |
| …  Nf6 4.Nc3 e6 5.Bg5 h6 6.Bh4 dxc4 7.e4 g5 8.Bg3 b5 9.Be2 | 2 texts became one | One of the main tries, with Ne5 and h4 to follow. | One of White's main tries, with Ne5 and h4 to follow. It is not the only one, and a full map of the alternatives is worth having before you commit rea… |
| … 6.Bh4 dxc4 7.e4 g5 8.Bg3 b5 9.Be2 Bb7 10.O-O Nbd7 11.Ne5 | shorter or clearer wording | THE MODERN SYSTEM, in Dreev's own words - this is how he characterises White's choice at t… | THE MODERN SYSTEM. From here Black has two genuinely different roads, and this is the single most important branching point in the whole variation. BR… |

## Semi-Slav: Moscow: 5.Bg5 h6 6.Bxf6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 | 3 texts became 2 | Always. This single move takes the Botvinnik Variation off the board permanently. | ESSENTIAL, AND THE MOVE THAT DEFINES OUR WHOLE APPROACH. WHY: it forces White to decide immediately, and above all it takes us OUT of the Botvinnik Va… |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bxf6 | 2 texts became one | The solid choice. White gives up the bishop pair for a small lead in space. | THE MOSCOW VARIATION proper. White gives up the bishop pair for extra space and a small lead in development. Grandmaster Alexey Dreev, who has played … |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bxf6 Qxf6 | text for the maker removed; 6 texts became 3 | THE STRUCTURE: we own the bishop pair and have no structural weaknesses at all. White has … | THE STRUCTURE: we own the bishop pair and have no structural weaknesses at all. White has slightly more space and easier short-term piece play. THIS I… |
| … c3 e6 5.Bg5 h6 6.Bxf6 Qxf6 7.e3 Nd7 8.Bd3 dxc4 9.Bxc4 g6 | 6 texts became 3 | THE KEY LITTLE MOVE. It looks slow. It is essential: 1. It gives the queen a home on g7 in… | THE KEY MOVE OF THE WHOLE CHAPTER. This is the modern main line, the move that took over from the older ...Bd6 set-up because it is sharper and gives … |
| …  Qxf6 7.e3 Nd7 8.Bd3 dxc4 9.Bxc4 g6 10.O-O Bg7 11.e4 O-O | text for the maker removed; 3 texts became 2 | A pleasant position for Black. OUR PLAN: play ...e5 or ...c5 at the right moment, and let … | A pleasant position for Black. OUR PLAN: play ...e5 or ...c5 at the right moment, and let the bishop pair speak once the position opens. WHY THIS IS E… |
| …  Nd7 8.Bd3 dxc4 9.Bxc4 g6 10.O-O Bg7 11.e4 O-O 12.Rc1 e5 | 3 texts became one | THE FREEING BREAK, played only once every piece is developed. WHEN TO PLAY ...e5 AND WHEN … | THE FREEING BREAK. Time it right and the game is fully equal. WHEN TO PLAY ...e5 AND WHEN ...c5: - ...e5 when your pieces are ready and White's centre… |
| … 3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bxf6 Qxf6 7.e4 dxe4 8.Nxe4 Qf4 | honest note: Stockfish knows a stronger move | An active square: the queen eyes e4 and c4 and White must spend time on her. | An active square: the queen eyes e4 and c4 and White must spend time on her. |
| … O-O 12.dxc5 Rd8 13.Qc2 Na6 14.Be2 e5 15.b4 e4 16.Nd2 Bf5 | honest note: Stockfish knows a stronger move | - | Stronger here: 16...Qxa1+. The rook on a1 is free. After 17.Nb1 our queen looks trapped, but ...Nb8, ...Nc6 and ...Nd4 hit White's queen in time, and … |
| …  9.e3 cxd4 10.exd4 Nc6 11.Qa4 Be7 12.Nxc6 Bd7 13.Bxc4 e5 | honest note: Stockfish knows a stronger move | - | Stronger here: 13...bxc6. Take the knight back first, and the game is even. After 13...e5 14.dxe5 White keeps the better game. |
| … xf6 7.a3 dxc4 8.Ne5 c5 9.e3 cxd4 10.exd4 Nc6 11.Bxc4 Be7 | honest note: Stockfish knows a stronger move | - | Stronger here: 11...Nxe5 12.dxe5 Qxe5+, and we have won a pawn. After 11...Be7 the game is about even. |
| …  Nf6 4.Nc3 e6 5.Bg5 h6 6.Bxf6 Qxf6 7.Qb3 dxc4 8.Qxc4 Nd7 | shorter or clearer wording | and we are fine. | And we are fine. |
| … 1.O-O Be7 12.Rfe1 exd4 13.Nxd4 O-O 14.Rad1 Nc5 15.g3 Qc7 | honest note: Stockfish knows a stronger move | - | Stronger here: 15...Nxb3. White attacked our queen, but his own queen on b3 hangs too. After 16.gxf4 Nxd4 we are a piece up. |

## Semi-Slav: Meran: 6.Bd3 dxc4 7.Bxc4 b5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 | text for the maker removed; 5 texts became none (they stood in the wrong course) | THIS COURSE IS DIFFERENT FROM THE OTHER THREE. The opening courses tell you WHICH MOVES to… | - |
| 1.d4 c6 | text for the maker removed; 5 texts became 3 | THE FIVE RECURRING DECISIONS OF YOUR BLACK REPERTOIRE. Almost every game you play with 1..… | THE SAME FIRST MOVE AS AGAINST 1.e4. That is the whole point of this repertoire. ONE WARNING: White can now play 2.e4, and you are simply in a Caro-Ka… |
| 1.d4 c6 2.c4 d5 | text for the maker removed; 9 texts became 3 | AT THIS LEVEL YOUR OPPONENTS PREPARE, AND THE SEMI-SLAV PUNISHES SLOPPINESS. Pavlovic comp… | Now we have a Slav. From here we aim for one specific structure: pawns on c6, d5 and e6. |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 | 3 texts became one | And that is the whole system. | THE SEMI-SLAV. Look at our pawns: c6, d5 and e6. WHY THIS FORMATION IS SO GOOD: 1. It is extremely solid. Every pawn is defended by another pawn. 2. I… |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7 | text for the maker removed; 4 texts became one | Our tabiya. | Our tabiya. The knight supports ...c5 and ...e5 and keeps everything together. White has two main tries now: 6.Bd3, the Meran, and 6.Qc2, the Anti-Mer… |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7 6.Bd3 | shorter or clearer wording | The main line. White develops naturally and prepares to castle. | THE MERAN. White refuses to play a waiting move and sends the bishop straight to d3, and that choice has a hidden cost: it hands us a free tempo. WHY … |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7 6.Bd3 dxc4 | text for the maker removed; 5 texts became 3 | THE MERAN. Now our plan is fixed and easy to remember: 1. Take on c4 with tempo. 2. Play .… | WHY WHITE ALLOWS THIS TEMPO LOSS: Lakdawala's own explanation is the clearest way to remember it. White's bishop move to d3 costs him a tempo now, on … |
| … Nc3 e6 5.e3 Nbd7 6.Bd3 dxc4 7.Bxc4 b5 8.Bd3 Bb7 9.O-O a6 | 4 texts became 3 | SUPPORTING THE BREAK. Do not rush ...c5 - it needs ...a6 or ...b4 behind it, or White simp… | The classical Meran move order. Every move has a job: ...b5 gains space, ...Bb7 activates the problem bishop, ...a6 supports b5 so that ...c5 comes wi… |
| … e3 Nbd7 6.Bd3 dxc4 7.Bxc4 b5 8.Bd3 Bb7 9.O-O a6 10.e4 c5 | 2 texts became one | THE BREAK. Everything so far was preparation for this move. | THE CENTRAL BREAK. Where a Queen's Gambit Declined structure asks Black to accept a cramped position, the Semi-Slav asks for a fight in the centre at … |
| … Bd3 dxc4 7.Bxc4 b5 8.Bd3 Bb7 9.O-O a6 10.e4 c5 11.d5 Qc7 | 4 texts became 3 | STEP OFF THE d-FILE FIRST. This is a habit, not a one-off: in every Meran line, before you… | STEP OFF THE d-FILE FIRST. This is a habit, not a one-off: in every Meran line, before you open the centre, ask where your queen is standing. |
| … c4 b5 8.Bd3 Bb7 9.O-O a6 10.e4 c5 11.d5 Qc7 12.dxe6 fxe6 | text for the maker removed; 5 texts became 3 | We accept a loose e6-pawn for the half-open f-file and a mobile centre. | WHY WE RECAPTURE THIS WAY: the f-file opens for our rook and our centre stays intact. Yes, e6 looks loose. It is defended three times and White cannot… |
| …  Bb7 9.O-O a6 10.e4 c5 11.d5 Qc7 12.dxe6 fxe6 13.Bc2 Bd6 | 2 texts became one | Our bishop takes the best diagonal and covers e5 and h2. | Fighting for the key central dark squares, e5 and f4, rather than the more passive ...Be7. |
| … 6 4.Nc3 e6 5.e3 Nbd7 6.Bd3 dxc4 7.Bxc4 b5 8.Bd3 Bb7 9.a3 | 2 texts became one | THE MODERN MAIN LINE. White stops ...b4 before it starts and prepares a slow build-up. Pav… | THE MODERN MAIN LINE. White stops ...b4 before it starts and prepares a slow build-up. Pavlovic notes something important here: the 6.Bd3 and 6.Qc2 sy… |
| … Nc3 e6 5.e3 Nbd7 6.Bd3 dxc4 7.Bxc4 b5 8.Bd3 Bb7 9.a3 Bd6 | 2 texts became one | Now standard, and preferred to the older 9...b4. That older move allows 10.Ne4 Nxe4 11.Bxe… | Now standard, and preferred to the older 9...b4. That older move allows 10.Ne4 Nxe4 11.Bxe4 bxa3 12.O-O Bd6, when White has three separate tries that … |
| … .Bd3 dxc4 7.Bxc4 b5 8.Bd3 Bb7 9.a3 Bd6 10.O-O O-O 11.Qc2 | text for the maker removed; 2 texts became one | The main branching point of the whole variation. | We are back in the structure of the main line: the two systems merge. |
| …  dxc4 7.Bxc4 b5 8.Bd3 Bb7 9.a3 Bd6 10.O-O O-O 11.Qc2 Rc8 | 2 texts became one | THE MODERN TREATMENT. Black prepares ...c5 at once. The old main line was 11...a5, played … | THE MODERN TREATMENT. Black prepares ...c5 at once. The old main line was 11...a5, played by Anand and Shirov. It has been replaced by this rook move … |
| … .Nge4 Be7 14.Rd1 Qb6 15.Nxf6+ Nxf6 16.Qe2 Rfd8 17.b3 Ba6 | honest note: Stockfish knows a stronger move | - | Stronger here: 17...c5, again the break. After 17...Ba6 18.b4 White is a little better. |
| … Nxf6+ Nxf6 16.Qe2 Rfd8 17.b3 Ba6 18.Bb2 Rc7 19.Rac1 Rdc8 | honest note: Stockfish knows a stronger move | Black has equalised comfortably. | Stronger here: 19...Bb7. After 19...Rdc8 White has 20.Na4: the knight hits the queen, and after 20...bxa4 21.Bxa6 White is clearly better. |
| … c4 b5 8.Bd3 Bb7 9.a3 Bd6 10.O-O O-O 11.Qc2 Rc8 12.Bd2 b4 | honest note: Stockfish knows a stronger move | - | Stronger here: 12...c5, the break we are waiting for. After 12...b4 13.axb4 Bxb4 14.Rxa7 White has won a pawn. |
| … 6 10.O-O O-O 11.Qc2 Rc8 12.Bd2 b4 13.Na4 c5 14.dxc5 Nxc5 | shorter or clearer wording | and Black is fine. | And Black is fine. |
| …  3.Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7 6.Bd3 dxc4 7.Bxc4 b5 8.Bb3 | chess mistake corrected; text for the maker removed; 3 texts became one | White keeps the bishop aimed at e6 and f7. | THE POSITIONAL ALTERNATIVE IS 8.Be2 b4 9.Na4 Bb7 10.O-O Be7 11.a3 a5 12.Qc2 O-O - White is not going for a quick e4, so we simply develop and play ...… |
| … Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7 6.Bd3 dxc4 7.Bxc4 b5 8.Bb3 b4 | text for the maker removed; 4 texts became 3 | Pavlovic calls this best. The principle is the same as in Lesson 01: deflect the knight be… | Pavlovic's recommendation, and the point is timing again: we chase the knight BEFORE White is organised. |
| …  Nbd7 6.Bd3 dxc4 7.Bxc4 b5 8.Bb3 b4 9.Ne2 Bb7 10.O-O Bd6 | shorter or clearer wording | Our standard set-up: bishop on the long diagonal, bishop on d6, and ...c5 to follow. | Our standard set-up: bishop on the long diagonal, bishop on d6, and ...c5 to follow. |
| … b4 9.Ne2 Bb7 10.O-O Bd6 11.Ng3 c5 12.d5 Bxg3 13.dxe6 Qc7 | honest note: Stockfish knows a stronger move | A sharp line where Black is fine - note how ...Qc7 keeps appearing as the safety move. | Careful, the bishop on g3 is attacked. Stronger here: 13...Bc7. After 14.exd7+ Qxd7 15.Qxd7+ Nxd7 the game is even. After 13...Qc7 White has 14.exd7+ … |
| … .Bd3 dxc4 7.Bxc4 b5 8.Bb3 b4 9.Ne2 Bb7 10.O-O Bd6 11.Nf4 | 2 texts became one | Heading for the light squares around e6 and d5. | Heading for the light squares around e6 and d5. |
| … .Bxc4 b5 8.Bb3 b4 9.Ne2 Bb7 10.O-O Bd6 11.Nf4 O-O 12.Ng5 | 2 texts became one | Just as in the Sicilian, White prepares a sacrifice on e6 or f7. | Just as in the Sicilian, White prepares a sacrifice on e6 or f7. |
| …  b5 8.Bb3 b4 9.Ne2 Bb7 10.O-O Bd6 11.Nf4 O-O 12.Ng5 Bxf4 | 2 texts became one | Pavlovic calls this a good choice, and the safest. We remove the most dangerous attacker. | Pavlovic calls this a good choice and the safest. We remove the attacking knight and accept the doubled pawn. |
| …  dxc4 7.Bxc4 b5 8.Bb3 b4 9.Na4 Bb7 10.Bd2 Be7 11.Rc1 O-O | shorter or clearer wording | and Black is comfortable - the knight on a4 is offside. | And Black is comfortable - the knight on a4 is offside. |

## Semi-Slav: Anti-Meran: 6.Qc2

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7 6.Qc2 | text for the maker removed; 7 texts became 3 | WHAT WHITE IS REALLY DOING, in four points: 1. He prepares b3, so that after a later ...dx… | THE ANTI-MERAN. A tricky waiting move, and it does four things at once: 1. It prepares b3, so that after a later ...dxc4 White can recapture with a PA… |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7 6.Qc2 Bd6 | 4 texts became 2 | We develop and wait. Do not commit the centre yet. | OUR ANSWER. We simply develop, and keep ...dxc4 in reserve for a moment when it actually works. This is the same principle as everywhere in this reper… |
| … f3 Nf6 4.Nc3 e6 5.e3 Nbd7 6.Qc2 Bd6 7.Bd3 O-O 8.O-O dxc4 | 3 texts became one | NOW. The bishop must recapture, so the whole point of White's set-up has evaporated. | NOW. The bishop must recapture, so the whole point of putting the queen on c2 has evaporated. |
| … 4.Nc3 e6 5.e3 Nbd7 6.Qc2 Bd6 7.Bd3 O-O 8.O-O dxc4 9.Bxc4 | text for the maker removed | EDITORIAL NOTE ON MOVE ORDER: your repertoire course continues here with 9...b5 immediatel… | The standard Meran technique is 9...b5 at once: it hits the bishop and gains a tempo before anything else. Dreev himself prefers 9...a6 first, keeping… |
| … Nbd7 6.Qc2 Bd6 7.Bd3 O-O 8.O-O dxc4 9.Bxc4 b5 10.Bd3 Bb7 | 2 texts became one | We have our Meran set-up after all, and White's queen on c2 is not especially useful. THE … | We have our Meran set-up after all, and White's queen on c2 is not especially useful. HERE IS THE PAYOFF, and it is worth spelling out in full: once w… |
| … .Qc2 Bd6 7.Bd3 O-O 8.O-O dxc4 9.Bxc4 b5 10.Bd3 Bb7 11.a3 | text for the maker removed; 2 texts became one | The main branching point of the whole variation. | We are back in the structure of the main line: the two systems merge. |
| … 4.Nc3 e6 5.e3 Nbd7 6.Qc2 Bd6 7.Be2 O-O 8.O-O dxc4 9.Bxc4 | text for the maker removed | EDITORIAL NOTE ON MOVE ORDER: your repertoire course continues here with 9...b5 immediatel… | The standard Meran technique is 9...b5 at once: it hits the bishop and gains a tempo before anything else. Dreev himself prefers 9...a6 first, keeping… |

## Semi-Slav: Catalan set-up: 5.g3

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.g3 | 3 texts became 2 | Popularised at the top by Kramnik and Gelfand, and the line that reaches you through the 4… | THE CATALAN SET-UP, popularised at the top by Kramnik and Gelfand. White fianchettoes and puts long-term pressure on d5 and the long diagonal. Lakdawa… |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.g3 dxc4 | 4 texts became 2 | Accept. Lakdawala's assessment: this is risky for White, because he is effectively gambiti… | Accept. Lakdawala's assessment: this is risky for White, because he is effectively gambiting c4. Dreev himself made exactly this choice with Black, in… |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.g3 dxc4 6.Bg2 b5 7.Ne5 | chess mistake corrected; 3 texts became one | The main attempt to regain the pawn quickly, hitting c6. | The main attempt to recover the pawn quickly. WHAT IF WHITE INSTEAD PLAYS SLOWLY? Vladimir Kramnik himself, as White, once tried 7.a4 against Alexande… |
| … .Nf3 Nf6 4.Nc3 e6 5.g3 dxc4 6.Bg2 b5 7.O-O Bb7 8.b3 cxb3 | honest note: Stockfish knows a stronger move | - | Stronger here: 8...b4. The knight has to go to a4, and ...c3 comes next. After 8...cxb3 9.Qxb3 the game is about even. |
| …  4.Nc3 e6 5.g3 dxc4 6.Bg2 b5 7.a4 b4 8.Na2 Be7 9.O-O O-O | shorter or clearer wording | and our extra pawn survives with a healthy position. Note that 8.Ne4?? simply drops a piec… | And our extra pawn survives with a healthy position. Note that 8.Ne4?? simply drops a piece to 8...Nxe4, since the g2-bishop is blocked by its own kni… |

## Semi-Slav: Slow Slav: 4.e3 Bf5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.e3 | 4 texts became 2 | White has NOT committed the knight to c3. That single detail changes our whole approach. | White has NOT committed the knight to c3. That single detail changes our whole approach. This move order is becoming steadily more popular, precisely … |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.e3 Bf5 | 5 texts became 2 | THE BISHOP COMES OUT because White has not played Nc3 and there is no compensation on offe… | THE BISHOP COMES OUT, because here we get nothing in return for shutting it in. Compare the two cases side by side: - SEMI-SLAV proper (White played N… |
| … c4 d5 3.Nf3 Nf6 4.e3 Bf5 5.Nc3 e6 6.Bd3 Bxd3 7.Qxd3 Nbd7 | 2 texts became one | A comfortable game: we have traded our problem piece for White's good bishop. | A comfortable game: we have traded our problem piece for White's good bishop. In Lakdawala's own assessment this is actually the more passive try for … |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.e3 Bf5 5.Nc3 e6 6.Nh4 | 7 texts became 3 | THE KEY MOVE. Chase the bishop and take the bishop pair. Without this, White has nothing. | THE KEY MOVE, and by some distance the only real try for an advantage. Chase the bishop and take the bishop pair. Without this, White has nothing. |
| … .c4 d5 3.Nf3 Nf6 4.e3 Bf5 5.Nc3 e6 6.Nh4 Bg6 7.Nxg6 hxg6 | 4 texts became 2 | THE STRUCTURE THAT APPEARS IN FOUR DIFFERENT PARTS OF YOUR REPERTOIRE: - here, in the Slav… | ACCEPT THE DOUBLED PAWNS, and be happy about it. WHY THIS IS GOOD FOR US, and you have seen this exact structure in the Caro-Kann course: 1. The h-fil… |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.e3 Bf5 5.Nbd2 | shorter or clearer wording | A GENUINE ALTERNATIVE WORTH KNOWING, and it is not our own invention - it is Lakdawala's o… | A GENUINE ALTERNATIVE WORTH KNOWING. Lakdawala recommends it for White, so you should expect to meet it. Keeping the knight off c3 means it does not b… |

## Semi-Slav: Exchange Slav: 3.cxd5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 c6 2.c4 d5 3.cxd5 | 2 texts became one | THE EXCHANGE SLAV. You will meet this often at club level, and it is the line most players… | THE EXCHANGE SLAV. You will meet this often at club level, and it is the line most players find frustrating. WHY IT IS ANNOYING: the position is symme… |
| 1.d4 c6 2.c4 d5 3.cxd5 cxd5 4.Nc3 Nf6 5.Nf3 Nc6 6.Bf4 | 2 texts became one | The main set-up. | The main set-up, and the point where the real fight begins. |
| 1.d4 c6 2.c4 d5 3.cxd5 cxd5 4.Nc3 Nf6 5.Nf3 Nc6 6.Bf4 Ne4 | text for the maker removed; 6 texts became 3 | We refuse to co-operate. At this level the psychological point matters more than the objec… | OUR ANSWER: refuse to co-operate. This move deliberately unbalances the position. Lakdawala's point is exactly this - against an opponent who wants ev… |
| … 6 2.c4 d5 3.cxd5 cxd5 4.Nc3 Nf6 5.Nf3 Nc6 6.Bf4 Ne4 7.e3 | 2 texts became none (they stood in the wrong course) | The main line. | - |
| … xd5 4.Nc3 Nf6 5.Nf3 Nc6 6.Bf4 Ne4 7.Nxe4 dxe4 8.Nd2 Qxd4 | 2 texts became one | We simply pick up the pawn - the e4-pawn is not hanging because of the fork on d4. | We simply pick up the pawn, and the queen on d4 protects our own pawn on e4 at the same time. |
| …  cxd5 4.Nc3 Nf6 5.Nf3 Nc6 6.Bf4 Ne4 7.Nxe4 dxe4 8.Nd2 f5 | honest note: Stockfish knows a stronger move | We keep the space. The e4-pawn cramps White permanently and there is nothing concrete for … | We keep the extra space. The pawn on e4 cramps White, our knight comes to e7 or a5, and there is nothing concrete for him to attack. |
| 1.d4 c6 2.c4 d5 3.cxd5 cxd5 4.Nc3 Nf6 5.Bf4 Nc6 | standard sentence replaced by what the move does | This is the Slav Defense Exchange Variation. I met this position 6 times in my own games. … | I had this position 6 times in my own games, and this is what I play. It develops the knight and keeps an eye on d4 and e5. Stockfish says: they are s… |

## Semi-Slav: Slav: 2.c4 d5 3.e3

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 c6 2.c4 d5 3.e3 Nf6 | standard sentence replaced by what the move does | This is the Slav Defense. I met this position 10 times in my own games. This is my own mov… | I had this position 10 times in my own games, and this is what I play. It develops the knight and keeps an eye on e4 and d5. Stockfish says: equal (-0… |

## Semi-Slav: London: 2.Bf4 Qb6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 c6 2.Bf4 Qb6 | 3 texts became 2 | THE STRUCTURE HERE IS PSYCHOLOGICAL BEFORE IT IS POSITIONAL. A system player wants to make… | Straight at the loose b2-pawn, before White is organised. THE POINT: this is not a trap, it is a positional gain. Every way White defends has a drawba… |
| 1.d4 c6 2.Bf4 Qb6 3.b3 | 2 texts became one | The solid answer you already know. Here is what to do when White is greedier or trickier. | The solid answer you already know. Here is what to do when White is greedier or trickier. |
| 1.d4 c6 2.Bf4 Qb6 3.b3 d5 4.Nf3 Nf6 5.e3 Bf5 | 2 texts became one | Bishop out before ...e6. The rule that governs your entire black repertoire. | Bishop out before ...e6. The rule that governs your entire black repertoire. |
| …  2.Bf4 Qb6 3.b3 d5 4.Nf3 Nf6 5.e3 Bf5 6.c4 e6 7.Bd3 Bxd3 | 2 texts became one | Accept. Trading our problem piece for White's best piece is a small strategic victory. | Accept. Trading our problem piece for White's best piece is a small strategic victory. |
| … Nf3 Nf6 5.e3 Bf5 6.c4 e6 7.Bd3 Bxd3 8.Qxd3 Nbd7 9.c5 Qd8 | text for the maker removed; 5 texts became 2 | THE RETREAT, and the hardest thing to teach. Students hate this move. It looks like three … | THE RETREAT, and the hardest move to believe in. It looks like three wasted tempi. It is not: the queen forced b3 and c5, and BOTH of those pawns are … |
| … e6 7.Bd3 Bxd3 8.Qxd3 Nbd7 9.c5 Qd8 10.O-O Be7 11.Nc3 Nh5 | 3 texts became one | THE KEY MANOEUVRE: trade the London bishop, the piece the entire system is built around. W… | THE KEY MANOEUVRE: trade the London bishop, the piece the entire system is built around. Without it, White has no system - just an ordinary position. |
| … d7 9.c5 Qd8 10.O-O Be7 11.Nc3 Nh5 12.b4 Nxf4 13.exf4 O-O | 2 texts became one | A good game for Black. OUR PLAN: undermine c5 with ...b6, and use the half-open lines that… | A good game for Black. OUR PLAN: undermine c5 with ...b6, and use the half-open lines that follow. WHY YOU CAN TRUST THIS FAMILY OF SYSTEMS TO BE HARM… |
| … d8 10.O-O Be7 11.Nc3 Nh5 12.b4 Nxf4 13.exf4 O-O 14.a3 b6 | shorter or clearer wording | UNDERMINING. The c5-pawn was White's space advantage; once it falls or is exchanged, the b… | Undermining c5. After the exchange on c5 we get the open b- and c-files and White's pawn on f4 is a liability rather than a strength. |
| … 12.b4 Nxf4 13.exf4 O-O 14.a3 b6 15.Rab1 bxc5 16.bxc5 Qc7 | 3 texts became 2 | A good game with a clear plan and no theory. THE GENERAL METHOD AGAINST ANY SYSTEM OPENING… | A good game with a clear plan and no theory. THE GENERAL METHOD AGAINST ANY SYSTEM OPENING, and it transfers to the Colle, the Torre and the Jobava: 1… |
| 1.d4 c6 2.Bf4 Qb6 3.Qc1 d5 | honest note: Stockfish knows a stronger move | - | Look twice: White guarded b2 and forgot d4. 3...Qxd4 wins a pawn, and after 4.Nf3 Qc5 the queen is safe. 3...d5 is the quiet road. |
| 1.d4 c6 2.Bf4 Qb6 3.Qc1 d5 4.Nf3 Nf6 5.e3 Bf5 | 2 texts became one | White's queen is passive and blocks his own rook. We have effectively won a tempo against … | White's queen is passive and blocks his own rook. We have effectively won a tempo against a system opening - which is exactly the point of 2...Qb6. |
| 1.d4 c6 2.Bf4 Qb6 3.Nc3 d5 | text for the maker removed | We simply develop. Taking on b2 is possible but sharp - see the note in Lesson 08. | We simply develop. Taking on b2 is possible but sharp. |
| 1.d4 c6 2.Bf4 Qb6 3.Nc3 d5 4.Nf3 Nf6 5.e3 Bf5 | honest note: Stockfish knows a stronger move | The simple route stays correct at this level. If you want more, see the note below. | The simple route: the bishop comes out before ...e6. If you want more: 5...Qxb2 is possible here. After 6.Na4 Qa3 the queen gets home, and we keep the… |

## Semi-Slav: 1.d4 c6 (2.e3, 2.Nc3, 2.d5, 2.c3)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 c6 2.e3 d5 | standard sentence replaced by what the move does | This is the Queens Pawn Opening. I met this position 30 times in my own games. This is my … | I had this position 30 times in my own games, and this is what I play. It takes its share of the centre. It also opens the diagonal for the bishop on … |
| 1.d4 c6 2.Nc3 d5 | standard sentence replaced by what the move does | This is the Queens Pawn Opening Chigorin Variation. I met this position 12 times in my own… | I had this position 12 times in my own games, and this is what I play. It takes its share of the centre. It also opens the diagonal for the bishop on … |
| 1.d4 c6 2.c3 d5 | standard sentence replaced by what the move does | This is the Queens Pawn Opening. I met this position 5 times in my own games. This is my o… | I had this position 5 times in my own games, and this is what I play. It takes its share of the centre. It also opens the diagonal for the bishop on c… |
| 1.d4 c6 2.d5 cxd5 | standard sentence replaced by what the move does | This is the Queens Pawn Opening. I met this position 10 times in my own games. This is my … | I had this position 10 times in my own games, and this is what I play. It takes the pawn on d5. Stockfish says: you are slightly better (+0.7). |

## Semi-Slav: English: 1.c4

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.c4 c6 | text for the maker removed; 2 texts became one | THE ENGLISH. Same first move as always - and in practice White almost always transposes in… | THE ENGLISH. Same first move as always, and in practice White almost always transposes into something we already know. WHERE THE MOVES LEAD: - 2.d4 d5… |
| 1.c4 c6 2.Nc3 d5 | standard sentence replaced by what the move does | This is the Slav Defense Exchange Variation. I met this position 19 times in my own games.… | I had this position 19 times in my own games, and this is what I play. It hits the pawn on c4, which has no guard. Stockfish says: they are slightly b… |
| 1.c4 c6 2.d4 d5 | standard sentence replaced by what the move does | This is the Slav Defense Modern Exchange Variation. I met this position 9 times in my own … | I had this position 9 times in my own games, and this is what I play. It hits the pawn on c4, which has no guard. Stockfish says: equal (-0.2). |
| 1.c4 c6 2.g3 d5 | standard sentence replaced by what the move does | This is the English Opening Caro Kann Defensive System. I met this position 6 times in my … | I had this position 6 times in my own games, and this is what I play. It hits the pawn on c4, which has no guard. Stockfish says: equal (-0.2). |
| 1.c4 c6 2.Nf3 d5 3.e3 | 2 texts became one | A quiet, flexible set-up. White keeps you guessing about where his central pawns will go. | A quiet, flexible set-up. White keeps you guessing about where his central pawns will go - that is the entire point of delaying d4. |
| 1.c4 c6 2.Nf3 d5 3.e3 Nf6 4.Nc3 Nbd7 | text for the maker removed; 2 texts became one | IMPORTANT MOVE ORDER POINT, and this is the whole lesson. Here we do NOT play 4...Bf5, eve… | IMPORTANT MOVE ORDER POINT, and this is the whole lesson. Here we do NOT play 4...Bf5, even though that is our habit everywhere else. The reason is co… |
| 1.c4 c6 2.Nf3 d5 3.e3 Nf6 4.Nc3 Nbd7 5.Qc2 e6 6.d4 | text for the maker removed; 7 texts became 3 | WHAT WHITE IS REALLY DOING, in four points: 1. He prepares b3, so that after a later ...dx… | THE ANTI-MERAN. A tricky waiting move, and it does four things at once: 1. It prepares b3, so that after a later ...dxc4 White can recapture with a PA… |

## Semi-Slav: Réti: 1.Nf3

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.Nf3 | text for the maker removed | SECTION A opens with the most theoretically complete game in the whole course. Nearly ever… | - |
| 1.Nf3 c6 2.d4 d5 | standard sentence replaced by what the move does | This is the Queens Pawn Opening Symmetrical Variation. I met this position 16 times in my … | I had this position 16 times in my own games, and this is what I play. It takes its share of the centre. It also opens the diagonal for the bishop on … |
| 1.Nf3 c6 2.g3 d5 3.Bg2 Bf5 | 2 texts became one | THE SETUP TO REMEMBER: we play a London System with the black pieces. Pawns on c6 and d5, … | THE SETUP TO REMEMBER: we play a London System with the black pieces. Pawns on c6 and d5, bishop out to f5 BEFORE ...e6, then ...e6, ...Bd6 or ...Be7,… |
| … 5.d3 h6 6.Nbd2 Nf6 7.Qe1 Be7 8.e4 Bh7 9.Qe2 O-O 10.b3 a5 | 2 texts became one | A comfortable, easy-to-play position. OUR PLANS: ...a4 to poke at the queenside, or ...Nbd… | A comfortable, easy-to-play position. OUR PLANS: ...a4 to poke at the queenside, or ...Nbd7 and ...c5 to hit the centre. Nothing forcing, nothing to m… |
| 1.Nf3 c6 2.c4 d5 | standard sentence replaced by what the move does | This is the English Opening Caro Kann Defensive System. I met this position 6 times in my … | I had this position 6 times in my own games, and this is what I play. It hits the pawn on c4, which has no guard. Stockfish says: they are slightly be… |

## Colle Model Games: 1.d4 d5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 | text for the maker removed; 5 texts became one | THIS COURSE IS DIFFERENT FROM THE OTHER THREE. The opening courses tell you WHICH MOVES to… | Complete tournament games, every one of them with a position from your own repertoire. Opening theory tells you what to play. A whole game shows you h… |
| 1.d4 d5 | text for the maker removed | WELCOME TO THE MODEL GAMES ENCYCLOPEDIA FOR YOUR BLACK REPERTOIRE. This course does for yo… | - |
| 1.d4 d5 2.Nf3 Nf6 3.e3 | 7 texts became 2 | YOU ALREADY KNOW THE SETUP. This course is about the part that actually decides games: kno… | This modest pawn move is the whole opening. It opens the diagonal for your light-squared bishop. IMPORTANT: your dark-squared bishop on c1 is now bloc… |
| … 5 3.e3 Nc6 4.c3 e6 5.Bd3 Nf6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 | text for the maker removed; 4 texts became one | THE KEY MOVE OF THE WHOLE COURSE. Trade on c5 FIRST, then play e4. WHY? Two reasons: 1. Bl… | THE KEY MOVE OF THE WHOLE COURSE. Trade on c5 FIRST, then play e4. WHY? Two reasons: 1. Black's pressure on your d4-pawn disappears. 2. His bishop lan… |
| … 3 Nc6 4.c3 e6 5.Bd3 Nf6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 | text for the maker removed; 4 texts became 2 | THE FORK IN THE ROAD. Everything up to here stays exactly as you already know it. Only mov… | THE FORK IN THE ROAD. You have two good moves here. 9.e4 is the classical Koltanowski: direct and attacking. Play it when your opponent is unknown or … |
| …  4.c3 e6 5.Bd3 Nf6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.e4 | text for the maker removed; 7 texts became one | Lessons 01-03: where 9.e4 runs out of steam. | THE BREAK. Everything you did was preparation for this one move. The centre opens, your bishop on d3 comes alive, and the attack begins. |
| … 3 e6 5.Bd3 Nf6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.e4 Qc7 | text for the maker removed; 3 texts became 2 | Black's most natural move. He defends and prepares to play ...e5 himself. | Black's most natural move. He defends c7 and prevents you from playing e5 with tempo, since e5 no longer hits a piece. Palliser calls this Black's mai… |
| … d3 Nf6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.e4 Qc7 10.exd5 | shorter or clearer wording | The simplest path. The main theoretical try is 10.Qe2, transposing into different structur… | The simplest path. The main theoretical try is 10.Qe2, transposing into different structures entirely (see the game Pecot-Tavares). |
| … 6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.e4 Qc7 10.exd5 exd5 | 3 texts became 2 | A DELIBERATE LOSS IN YOUR COURSE - and the most instructive game here. Colle himself, the … | A DELIBERATE LOSS IN YOUR COURSE - and the most instructive game here. Colle himself, the man the opening is named after, is about to be beaten by a s… |
| … c8 21.Nb3 Ba4 22.Rd4 Bxb3 23.Qxb3 Qxb3 24.axb3 Nf6 25.b4 | text for the maker removed | THE ENDGAME LESSON: material is level, but White has three real advantages - permanent con… | THE ENDGAME LESSON: material is level, but White has three real advantages - permanent control of d4, a healthier queenside majority, and a bishop aga… |
| …  Bd6 12.h3 Re8 13.Nbd4 Nxd4 14.Nxd4 Bd7 15.Qf3 a6 16.Nf5 | chess mistake corrected | The point. The knight cannot be taken (16...Bxf5 17.Bxf5 leaves White with the bishop pair… | The point. From f5 the knight looks at d6, g7 and h6. Black can take it: 16...Bxf5 17.Bxf5 gives White the two bishops, and the game stays about even. |
| … 3 35.Rh5+ Kg8 36.Qxb7 Qe1 37.Qd5+ Rf7 38.Rf5 Qf1+ 39.Kh4 | shorter or clearer wording | SUMMARY: 10...Be7 spends time trying to dodge a bishop trade that was never actually dange… | SUMMARY: 10...Be7 spends time trying to dodge a bishop trade that was never actually dangerous. The same lesson again: releasing central tension and l… |
| …  4.c3 e6 5.Bd3 Nf6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.b4 | 6 texts became 3 | THE PHOENIX. Instead of breaking in the centre, you gain queenside space and kick the bish… | THE PHOENIX. Instead of breaking in the centre, you gain queenside space and kick the bishop. WHAT YOU GET: 1. Queenside territory and the b4-b5 resou… |
| … Bd3 Nf6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.b4 Bd6 10.Bb2 | 2 texts became one | DEVELOP OR STABILISE? Both 10.Bb2 and 10.a3 are fully playable and it comes down to taste.… | DEVELOP OR STABILISE? Both 10.Bb2 and 10.a3 are fully playable and it comes down to taste - Lakdawala himself admits he has not fully decided. 10.Bb2 … |
| … c5 9.b4 Bd6 10.Bb2 e5 11.e4 dxe4 12.Nxe4 Nxe4 13.Bxe4 f5 | 3 texts became 2 | A very common practical try - and a mistake. Black looks like he is seizing the initiative… | A very common practical try - and a genuine mistake. Black looks like he is seizing the initiative, but he cannot hold this centre together. This is t… |
| …  12.Nxe4 Nxe4 13.Bxe4 f5 14.Bd5+ Kh8 15.b5 Ne7 16.c4 Ng6 | text for the maker removed | The move actually played in the source game - and a further inaccuracy. | The move played in the game, and a further inaccuracy. |
| … 6 17.h4 Nxh4 18.Nxe5 Qg5 19.f4 Bc5+ 20.Bd4 Bxd4+ 21.Qxd4 | 2 texts became one | As if by magic, Black is busted - White's powerfully centralised forces rule and Black can… | As if by magic, Black is busted - White's powerfully centralised forces rule and Black can barely move. |
| … 5 9.b4 Bd6 10.Bb2 e5 11.e4 dxe4 12.Nxe4 Nxe4 13.Bxe4 Be6 | text for the maker removed; 3 texts became 2 | The restrained and correct move - see Lesson 05 for the greedy 13...f5. | This time Black plays the solid try rather than the overextending 13...f5?!: objectively Black's best response to the whole 9.b4 plan. |
| … dxe4 12.Nxe4 Nxe4 13.Bxe4 Be6 14.Re1 Rc8 15.a3 h6 16.Qe2 | 3 texts became 2 | YOUR PLAN, IN ONE SENTENCE: play c3-c4, activate the queenside majority, and stop Black fr… | YOUR PLAN, IN ONE SENTENCE: play c3-c4, activate the queenside majority, and stop Black from rolling his kingside majority. Note the standing threat o… |
| … xe4 Be6 14.Re1 Rc8 15.a3 h6 16.Qe2 Re8 17.Rac1 Qc7 18.c4 | 3 texts became 2 | Achieved. Compare the two majorities: yours already threatens c5 and b5 undermining e5, wh… | Achieved. Compare the two majorities: yours already threatens c5 and b5 undermining e5, while Black's kingside majority is frozen. THIS IS THE WHOLE P… |
| … Bd3 Nf6 6.Nbd2 Bd6 7.O-O O-O 8.Qe2 Qc7 9.dxc5 Bxc5 10.e4 | shorter or clearer wording | Why e2 and not c2? On e2 the queen supports e4-e5, connects the rooks, and can swing to th… | Why e2 and not c2? On e2 the queen supports e4-e5, connects the rooks, and can swing to the kingside via e4 or h5 later. It also avoids the ...Nb4 tem… |
| …  Nf6 6.Nbd2 Bd6 7.O-O O-O 8.Qe2 Qc7 9.dxc5 Bxc5 10.e4 h6 | text for the maker removed; 7 texts became 3 | THE BEST DEFENCE, and what every well-prepared opponent plays. It takes g5 away from your … | THE POINT OF THIS GAME: Black spends a tempo to rule out any future Greek gift on h7. It is a completely reasonable idea and you will meet it often - … |
| … .Nbd2 Bd6 7.O-O O-O 8.Qe2 Qc7 9.dxc5 Bxc5 10.e4 h6 11.b4 | shorter or clearer wording | White switches straight to reversed-Semi-Slav mode rather than forcing the issue with an i… | White switches straight to reversed-Semi-Slav mode rather than forcing the issue with an immediate e4-e5. This is the same idea as in the 9.b4 Phoenix… |
| … O-O 8.Qe2 Qc7 9.dxc5 Bxc5 10.e4 h6 11.b4 Bb6 12.Bb2 dxe4 | shorter or clearer wording | Releasing the central tension helps White, as usual - see the note to move 9 in game 1. | Releasing the central tension helps White, as usual. |
| … 3 e6 5.Bd3 Nf6 6.Nbd2 Qc7 7.O-O Bd6 8.dxc5 Bxc5 9.e4 O-O | text for the maker removed; 3 texts became 2 | Black's most natural move. He defends and prepares to play ...e5 himself. | Black's most natural move. He defends c7 and prevents you from playing e5 with tempo, since e5 no longer hits a piece. Palliser calls this Black's mai… |
| …  Nge5 13.Nxe5 Nxe5 14.Be2 Rd8 15.Qb3 Bd7 16.f4 Ng6 17.c4 | shorter or clearer wording | The point of the whole plan - remember the idea from game 16: this is simply a Semi-Slav a… | The point of the whole plan - this is simply a Semi-Slav a tempo up, and c3-c4 is exactly the break that structure calls for. |
| …  Nf6 6.Nbd2 Be7 7.O-O O-O 8.Ne5 Nxe5 9.dxe5 Nd7 10.f4 f5 | 2 texts became one | Black's standard freeing try. | A near-forced structural decision, just as in a real French Defence - without it, White's space and attacking chances on the kingside simply grow unop… |
| … bd2 Be7 7.O-O O-O 8.Ne5 Nxe5 9.dxe5 Nd7 10.f4 f5 11.exf6 | 2 texts became one | ESSENTIAL. White has tried a host of alternatives here, but they are all inferior - when B… | ESSENTIAL. White has tried a host of alternatives here, but they are all inferior - when Black plays ...f5, you must always be ready to take en passan… |
| … O-O 8.Ne5 Nxe5 9.dxe5 Nd7 10.f4 f5 11.exf6 Nxf6 12.e4 c4 | shorter or clearer wording | Preparing counterplay with ...Nc5 - probably Black's best practical try. | A thematic pawn sacrifice-in-spirit: Black hands over the d4-square in exchange for activating his own game via c5 and, more importantly, the g4-squar… |
| … 2.Nf3 c5 3.e3 Nc6 4.c3 e6 5.Bd3 Nf6 6.Nbd2 Be7 7.O-O Qc7 | shorter or clearer wording | This move order rules out any Reversed Stonewall ideas for White (compare Section C) - the… | This move order rules out any Reversed Stonewall ideas for White: the queen defends e5 in advance. |

## Colle Model Games: 1.d4 Nf6 2.Nf3 e6 3.e3 d5 4.Bd3

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 Nf6 | text for the maker removed | SECTION D, the Advanced-level weapon from Cursus 3: 9.b4, nicknamed the Phoenix. THE CORE … | Black does not show his hand yet. You do not need to know it: 2.Nf3, 3.e3 and 4.Bd3, the same set-up as always. Most games come back to the positions … |
| 1.d4 Nf6 2.Nf3 e6 3.e3 d5 4.Bd3 c5 5.c3 | 2 texts became one | NOW we play c3, because Black attacks d4 and we need to defend it. GOLDEN RULE: play c3 on… | NOW we play c3, because Black attacks d4 and we need to defend it. GOLDEN RULE: play c3 only when Black plays ...c5. If you play c3 too early you wast… |
| 1.d4 Nf6 2.Nf3 e6 3.e3 d5 4.Bd3 c5 5.c3 Nbd7 | text for the maker removed; 5 texts became 3 | Black's second main system. Compared with ...Nc6: PLUS for Black: c5 is defended an extra … | Black's other main setup: the knight goes to d7 instead of c6. ONE THING CHANGES FOR YOU: do NOT play dxc5 here. Instead play Re1. Why? From d7 the kn… |
| … e6 3.e3 d5 4.Bd3 c5 5.c3 Nbd7 6.Nbd2 Bd6 7.O-O O-O 8.Re1 | text for the maker removed; 6 texts became 3 | NO dxc5 HERE. Memorise the rule: - knight on c6 → dxc5 then e4 - knight on d7 → Re1 then e… | The rook supports e3-e4 in advance, so that after the central exchanges White's rook - not just his queen and bishop - joins the attack. |
| … 3.e3 d5 4.Bd3 c5 5.c3 Nbd7 6.Nbd2 Bd6 7.O-O O-O 8.Re1 e5 | 4 texts became 3 | Black grabs the centre before you are ready. Punish it by opening lines immediately. | Black grabs the centre before you are ready. Punish it by opening lines immediately - this loosening try is even worse than it looks. |
| … .c3 Nbd7 6.Nbd2 Bd6 7.O-O O-O 8.Re1 e5 9.e4 cxd4 10.cxd4 | 2 texts became one | And you are back in a familiar Colle structure. WHY MOVE ORDERS MATTER AT YOUR LEVEL: 1. T… | And you are back in a familiar Colle structure. WHY MOVE ORDERS MATTER AT YOUR LEVEL: 1. They let you steer opponents into positions you know. 2. They… |
| … Qxd4 15.Nxd4 Nc5 16.Bd5 Nd3 17.Re3 Nf4 18.Bb3 Ng6 19.Nb5 | shorter or clearer wording | As so often in this structure, f7 turns out to be Black's soft spot - notice this same the… | As so often in this structure, f7 turns out to be Black's soft spot. You see the same theme in the games Colle-Duchamp and Kukov-Enchev. |
| … 6 24.Nc7 Rb8 25.Rxf7 Rxf7 26.Re7 Kh7 27.Rxf7 Kg6 28.Rxf4 | text for the maker removed | SUMMARY: this is the cleanest possible illustration of the Cursus 2 rule for facing ...Nbd… | SUMMARY: this is the cleanest possible illustration of the rule for facing ...Nbd7: Re1 first, then e3-e4, and do not worry when the centre liquidates… |
| … d2 Bd6 7.O-O O-O 8.Re1 e5 9.e4 dxe4 10.Nxe4 Nxe4 11.Bxe4 | shorter or clearer wording | IMPORTANT NUANCE, worth flagging clearly: here White recaptures with the BISHOP, not the r… | IMPORTANT NUANCE, worth flagging clearly: here White recaptures with the BISHOP, not the rook, even though this is the same Nbd7/Re1 family as the las… |
| … 33.Rg7 Kf6 34.Raf7+ Ke6 35.Re7+ Kf6 36.Rgf7+ Kg5 37.Re5+ | shorter or clearer wording | SUMMARY: the same message as the previous game, from a slightly different route - erasing … | SUMMARY: erasing every central pawn does not hand Black a free draw. As long as White is even fractionally ahead in development, keep finding active m… |
| …  8.Re1 e5 9.e4 dxe4 10.Nxe4 Nxe4 11.Bxe4 exd4 12.cxd4 h6 | shorter or clearer wording | Ruling out the Greek gift on h7 in one move, at the cost of a tempo and a fresh target on … | Ruling out the Greek gift on h7 in one move, at the cost of a tempo and a fresh target on h6 - the same idea and the same trade-off as in the game Pec… |
| … 0.a4 h4 41.a5 Rd2 42.a6 Nd7 43.Rc7 Ne5 44.Bh5 g4 45.Bxg4 | shorter or clearer wording | SUMMARY: know the difference between the two move orders. If Black plays ...e5 only after … | SUMMARY: know the difference between the two move orders. If Black plays ...e5 only after the central exchanges, recapture on e4 with the rook and aim… |
| … -O 8.Re1 Qc7 9.e4 cxd4 10.cxd4 dxe4 11.Nxe4 Nxe4 12.Rxe4 | 6 texts became 3 | TAKE WITH THE ROOK. This is why Re1 was played. If you recapture with the bishop you get a… | THE ROOK RECAPTURE. This is the whole reason Re1 was played on move eight. Ask yourself why it is better than 12.Bxe4. Answer: the bishop on e4 has no… |

## Colle Model Games: 1.d4 Nf6 2.Nf3 e6 3.e3 d5 4.Nbd2

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … 6 2.Nf3 e6 3.e3 d5 4.Nbd2 c5 5.c3 Bd6 6.Bd3 O-O 7.O-O b6 | shorter or clearer wording | A move-order error, and a common one from players who normally play the Grunfeld or anothe… | A move-order error, and a common one from players who normally play the Grunfeld or another fianchetto system with Black and are not familiar with Col… |
| 1.d4 Nf6 2.Nf3 e6 3.e3 d5 4.Nbd2 c5 5.c3 Be7 | text for the maker removed | SECTION C: Black develops solidly with ...Be7 instead of ...Bd6, and has not yet committed… | Black develops solidly with ...Be7 instead of ...Bd6, and has not yet committed his queenside knight to c6. That is your signal to leave the normal pl… |
| … 3.e3 d5 4.Nbd2 c5 5.c3 Be7 6.Bd3 O-O 7.Ne5 Nc6 8.f4 cxd4 | text for the maker removed | As a rule in this whole repertoire, an early ...c5xd4 tends to help White far more often t… | As a rule in this whole repertoire, an early ...c5xd4 tends to help White far more often than not - it opens the long diagonal for White's queen bisho… |

## Colle Model Games: 1.d4 Nf6 2.Nf3 e6 3.e3 c5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 Nf6 2.Nf3 e6 3.e3 c5 4.c3 d5 5.Bd3 | 2 texts became one | NOW we play c3, because Black attacks d4 and we need to defend it. GOLDEN RULE: play c3 on… | NOW we play c3, because Black attacks d4 and we need to defend it. GOLDEN RULE: play c3 only when Black plays ...c5. If you play c3 too early you wast… |
| … bd2 d5 6.Ne5 Bd6 7.f4 O-O 8.Bd3 Ba6 9.Bc2 Qc7 10.g4 cxd4 | shorter or clearer wording | Helping White yet again, as in the previous game. | Helping White yet again. |

## Colle Model Games: 1.d4 Nf6 2.Nf3 e6 3.e3 b6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| …  2.Nf3 e6 3.e3 b6 4.Bd3 Bb7 5.Nbd2 c5 6.O-O Nc6 7.c3 Be7 | shorter or clearer wording | The identical structural problem as the previous game - Black's knight covers e5, so the S… | Black's knight covers e5, so the Stonewall plan is not available here either. |
| …  4.Bd3 Bb7 5.Nbd2 c5 6.O-O Nc6 7.c3 Be7 8.e4 cxd4 9.cxd4 | shorter or clearer wording | THE CORRECT ANSWER, and the direct fix for White's mistake in the previous game. Recapturi… | THE CORRECT ANSWER. Recapturing with the pawn keeps the full centre intact and gives White a real space advantage to build on - exactly the difference… |
| …  2.Nf3 e6 3.e3 b6 4.Bd3 Bb7 5.Nbd2 c5 6.O-O Be7 7.c3 Nc6 | shorter or clearer wording | The identical structural problem as the previous game - Black's knight covers e5, so the S… | Black's knight covers e5, so the Stonewall plan is not available here either. |

## Colle Model Games: 1.d4 Nf6 2.Nf3 b6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 Nf6 2.Nf3 b6 | shorter or clearer wording | SECTION E, a short but important appendix. Your main plan against the Queen's Indian fianc… | Your main plan against the Queen's Indian fianchetto is the Reversed Stonewall, but that plan depends on getting your knight to e5 before Black finish… |

## Colle Model Games: 1.Nf3

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.Nf3 | text for the maker removed | SECTION A opens with the most theoretically complete game in the whole course. Nearly ever… | White starts with 1.Nf3 and comes back to the Colle by another move order. Nearly every branch of the opening is in this game, so treat it as a review… |

## Black Model Games: Semi-Slav: the Meran (6.Bd3)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 | text for the maker removed; 5 texts became none (they stood in the wrong course) | THIS COURSE IS DIFFERENT FROM THE OTHER THREE. The opening courses tell you WHICH MOVES to… | - |
| 1.d4 c6 | text for the maker removed | WELCOME TO THE MODEL GAMES ENCYCLOPEDIA FOR YOUR BLACK REPERTOIRE. This course does for yo… | Model games for your Black repertoire: strong players in exactly your seat. A repertoire teaches you the moves. A game teaches you what those moves ar… |
| 1.d4 c6 2.c4 d5 | text for the maker removed; 9 texts became 3 | AT THIS LEVEL YOUR OPPONENTS PREPARE, AND THE SEMI-SLAV PUNISHES SLOPPINESS. Pavlovic comp… | Now we have a Slav. From here we aim for one specific structure: pawns on c6, d5 and e6. |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 | 3 texts became one | And that is the whole system. | THE SEMI-SLAV. Look at our pawns: c6, d5 and e6. WHY THIS FORMATION IS SO GOOD: 1. It is extremely solid. Every pawn is defended by another pawn. 2. I… |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7 | text for the maker removed; 4 texts became one | Our tabiya. | Our tabiya. The knight supports ...c5 and ...e5 and keeps everything together. White has two main tries now: 6.Bd3, the Meran, and 6.Qc2, the Anti-Mer… |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7 6.Bd3 | shorter or clearer wording | The main line. White develops naturally and prepares to castle. | THE MERAN. White refuses to play a waiting move and sends the bishop straight to d3, and that choice has a hidden cost: it hands us a free tempo. WHY … |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7 6.Bd3 dxc4 | text for the maker removed; 5 texts became 3 | THE MERAN. Now our plan is fixed and easy to remember: 1. Take on c4 with tempo. 2. Play .… | WHY WHITE ALLOWS THIS TEMPO LOSS: Lakdawala's own explanation is the clearest way to remember it. White's bishop move to d3 costs him a tempo now, on … |
| … Nc3 e6 5.e3 Nbd7 6.Bd3 dxc4 7.Bxc4 b5 8.Bd3 Bb7 9.O-O a6 | 4 texts became 3 | SUPPORTING THE BREAK. Do not rush ...c5 - it needs ...a6 or ...b4 behind it, or White simp… | The classical Meran move order. Every move has a job: ...b5 gains space, ...Bb7 activates the problem bishop, ...a6 supports b5 so that ...c5 comes wi… |
| … e3 Nbd7 6.Bd3 dxc4 7.Bxc4 b5 8.Bd3 Bb7 9.O-O a6 10.e4 c5 | 2 texts became one | THE BREAK. Everything so far was preparation for this move. | THE CENTRAL BREAK. Where a Queen's Gambit Declined structure asks Black to accept a cramped position, the Semi-Slav asks for a fight in the centre at … |
| … Bd3 dxc4 7.Bxc4 b5 8.Bd3 Bb7 9.O-O a6 10.e4 c5 11.d5 Qc7 | 4 texts became 3 | STEP OFF THE d-FILE FIRST. This is a habit, not a one-off: in every Meran line, before you… | STEP OFF THE d-FILE FIRST. This is a habit, not a one-off: in every Meran line, before you open the centre, ask where your queen is standing. |
| … c4 b5 8.Bd3 Bb7 9.O-O a6 10.e4 c5 11.d5 Qc7 12.dxe6 fxe6 | text for the maker removed; 5 texts became 3 | We accept a loose e6-pawn for the half-open f-file and a mobile centre. | WHY WE RECAPTURE THIS WAY: the f-file opens for our rook and our centre stays intact. Yes, e6 looks loose. It is defended three times and White cannot… |
| …  Bb7 9.O-O a6 10.e4 c5 11.d5 Qc7 12.dxe6 fxe6 13.Bc2 Bd6 | 2 texts became one | Our bishop takes the best diagonal and covers e5 and h2. | Fighting for the key central dark squares, e5 and f4, rather than the more passive ...Be7. |
| … a6 10.e4 c5 11.d5 Qc7 12.dxe6 fxe6 13.Bc2 Bd6 14.Ng5 Bf8 | shorter or clearer wording | Solid. The bishop steps back to defend, and we prepare to castle by hand or go long. | The point: rather than committing the bishop further, Black keeps it flexible on f8, ready to support a kingside advance or simply stay out of tactics… |
| … 11.d5 Qc7 12.dxe6 fxe6 13.Bc2 Bd6 14.Ng5 Bf8 15.f4 O-O-O | shorter or clearer wording | CASTLING LONG, and the reasoning is worth teaching explicitly. 1. On the kingside our king… | CASTLING QUEENSIDE. This surprises most club players, so read the reasoning carefully. WHY IT IS RIGHT HERE: 1. Our king on the kingside would sit on … |
| … f8 15.f4 O-O-O 16.Qe1 e5 17.a4 b4 18.Ne2 h6 19.fxe5 Nxe5 | text for the maker removed | EXCERPT NOTE: this is the point where the opening and early middlegame plans of the ...a6 … | Here you have seen the whole plan of the Meran with ...a6: the queenside expansion, the central break, the bishop back to f8, and the kings on opposit… |
| … .Bd3 Bb7 9.O-O a6 10.e4 c5 11.d5 Qc7 12.dxe6 fxe6 13.Ng5 | shorter or clearer wording | A move earlier than in Game 01 - White tries to generate threats against e6 before Black h… | White tries to generate threats against e6 before Black has finished regrouping. |
| …  fxe6 13.Ng5 Qc6 14.a4 c4 15.Bc2 Bc5 16.b3 b4 17.Nf3 O-O | text for the maker removed | EXCERPT NOTE: the middlegame plans are now fully established - Black's pieces stream towar… | The plans are clear now: Black's pieces stream toward the dark squares (c5, d4, e5) that White's own pawn moves gave up, while White never found a wor… |
| …  Bd4 17.Bb2 e5 18.Rad1 Rd8 19.a4 Nf8 20.axb5 axb5 21.Ra1 | shorter or clearer wording | and Black's pieces dominate the central dark squares after ...Ng6. | And Black's pieces dominate the central dark squares after ...Ng6. |
| …  Qc6 14.f4 c4 15.Bc2 Bc5+ 16.Kh1 O-O 17.Qe2 e5 18.f5 Bd4 | shorter or clearer wording | and Black is already for choice, since the e6-square will soon fall under his control with… | And Black is already for choice, since the e6-square will soon fall under his control with a coming ...Nc5 or ...Nf8. |
| … 4 b5 8.Bd3 Bb7 9.O-O a6 10.e4 c5 11.d5 exd5 12.exd5 Nxd5 | shorter or clearer wording | pushes greed too far. | Pushes greed too far. |
| … .Bxc4 Nxc3 16.bxc3 O-O 17.axb5 axb5 18.Rxa8 Bxa8 19.Bxb5 | shorter or clearer wording | and it is White who ends up a clean pawn ahead. | And it is White who ends up a clean pawn ahead. |
| … 4 b5 8.Bd3 Bb7 9.O-O a6 10.a4 b4 11.Ne4 c5 12.Nxf6+ Nxf6 | shorter or clearer wording | recapturing with the knight keeps control of e5 and adds pressure to d4, which matters mor… | Recapturing with the knight keeps control of e5 and adds pressure to d4, which matters more here than the extra structural integrity of a pawn recaptu… |
| … Nxf6 13.b3 cxd4 14.Bb2 Bxf3 15.gxf3 Bc5 16.f4 O-O 17.Rc1 | shorter or clearer wording | and Black stands no worse, E.L'Ami-Ding Liren, Tromso 2014. | And Black stands no worse, E.L'Ami-Ding Liren, Tromso 2014. |
| … 3 Nbd7 6.Bd3 dxc4 7.Bxc4 b5 8.Bd3 Bb7 9.O-O a6 10.Qe2 c5 | shorter or clearer wording | when White allows the freeing break, Black should always take it. | When White allows the freeing break, Black should always take it. |
| …  11.Rd1 Qc7 12.e4 cxd4 13.Nxd4 Bc5 14.Be3 Qb6 15.Bc2 O-O | shorter or clearer wording | and Black equalised without any difficulty, L.Renaze-J.Boudre, Cannes 1997. | And Black equalised without any difficulty, L.Renaze-J.Boudre, Cannes 1997. |

## Black Model Games: Semi-Slav: the Anti-Meran (6.Qc2)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7 6.Qc2 | text for the maker removed; 7 texts became 3 | WHAT WHITE IS REALLY DOING, in four points: 1. He prepares b3, so that after a later ...dx… | THE ANTI-MERAN. A tricky waiting move, and it does four things at once: 1. It prepares b3, so that after a later ...dxc4 White can recapture with a PA… |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7 6.Qc2 Bd6 | 4 texts became 2 | We develop and wait. Do not commit the centre yet. | OUR ANSWER. We simply develop, and keep ...dxc4 in reserve for a moment when it actually works. This is the same principle as everywhere in this reper… |
| … f3 Nf6 4.Nc3 e6 5.e3 Nbd7 6.Qc2 Bd6 7.Bd3 O-O 8.O-O dxc4 | 3 texts became one | NOW. The bishop must recapture, so the whole point of White's set-up has evaporated. | NOW. The bishop must recapture, so the whole point of putting the queen on c2 has evaporated. |
| … 4.Nc3 e6 5.e3 Nbd7 6.Qc2 Bd6 7.Bd3 O-O 8.O-O dxc4 9.Bxc4 | text for the maker removed | EDITORIAL NOTE ON MOVE ORDER: your repertoire course continues here with 9...b5 immediatel… | The standard Meran technique is 9...b5 at once: it hits the bishop and gains a tempo before anything else. Dreev himself prefers 9...a6 first, keeping… |
| … c3 e6 5.e3 Nbd7 6.Qc2 Bd6 7.Bd3 O-O 8.O-O dxc4 9.Bxc4 a6 | shorter or clearer wording | (repertoire technique: 9...b5 10.Bd3 Bb7 11.a3 a6, transposing to very similar structures … | (repertoire technique: 9...b5 10.Bd3 Bb7 11.a3 a6, transposing to very similar structures a move later). |
| … .O-O dxc4 9.Bxc4 a6 10.Rd1 b5 11.Be2 Qc7 12.e4 e5 13.Bg5 | shorter or clearer wording | EXCERPT NOTE: the position after 13.Bg5 is a genuine main-line tabiya of the Anti-Meran, d… | A main-line tabiya of the Anti-Meran: balanced, and exactly the kind of position your repertoire is built to reach. The game stayed roughly level into… |

## Black Model Games: Semi-Slav: the Moscow (6.Bxf6)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 | 3 texts became 2 | Always. This single move takes the Botvinnik Variation off the board permanently. | ESSENTIAL, AND THE MOVE THAT DEFINES OUR WHOLE APPROACH. WHY: it forces White to decide immediately, and above all it takes us OUT of the Botvinnik Va… |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bxf6 | 2 texts became one | The solid choice. White gives up the bishop pair for a small lead in space. | THE MOSCOW VARIATION proper. White gives up the bishop pair for extra space and a small lead in development. Grandmaster Alexey Dreev, who has played … |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bxf6 Qxf6 | text for the maker removed; 6 texts became 3 | THE STRUCTURE: we own the bishop pair and have no structural weaknesses at all. White has … | THE STRUCTURE: we own the bishop pair and have no structural weaknesses at all. White has slightly more space and easier short-term piece play. THIS I… |
| … c3 e6 5.Bg5 h6 6.Bxf6 Qxf6 7.e3 Nd7 8.Bd3 dxc4 9.Bxc4 g6 | 6 texts became 3 | THE KEY LITTLE MOVE. It looks slow. It is essential: 1. It gives the queen a home on g7 in… | THE KEY MOVE OF THE WHOLE CHAPTER. This is the modern main line, the move that took over from the older ...Bd6 set-up because it is sharper and gives … |

## Black Model Games: Semi-Slav: the Anti-Moscow (6.Bh4)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bh4 | text for the maker removed; 7 texts became 2 | THE UPGRADE YOU WERE PROMISED IN THE EARLIER COURSES. In the Speedcourse and Intermediate … | WATCH OUT. This looks like a quiet retreat. It is not. White is offering a pawn: after 6...dxc4 7.e4 g5 8.Bg3 b5 we reach one of the sharpest gambits … |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bh4 dxc4 | 2 texts became one | We take the pawn. | We take the pawn. Declining with 6...Be7 is always available and always sound; this is what you add once you are ready for sharper, more theoretical p… |
| …  3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bh4 dxc4 7.e4 g5 8.Bg3 b5 | shorter or clearer wording | THE TABIYA OF THE MOSCOW GAMBIT. Lakdawala calls this easily the scariest chapter in his b… | THE TABIYA OF THE GAMBIT. Look at what both sides have: WHAT WE HAVE: an extra pawn, a big queenside pawn mass, and the two bishops in prospect. WHAT … |

## Black Model Games: Slav: the Exchange (3.cxd5)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 c6 2.c4 d5 3.cxd5 | 2 texts became one | THE EXCHANGE SLAV. You will meet this often at club level, and it is the line most players… | THE EXCHANGE SLAV. You will meet this often at club level, and it is the line most players find frustrating. WHY IT IS ANNOYING: the position is symme… |
| 1.d4 c6 2.c4 d5 3.cxd5 cxd5 4.Nc3 Nf6 5.Nf3 Nc6 6.Bf4 | 2 texts became one | The main set-up. | The main set-up, and the point where the real fight begins. |
| 1.d4 c6 2.c4 d5 3.cxd5 cxd5 4.Nc3 Nf6 5.Nf3 Nc6 6.Bf4 Ne4 | text for the maker removed; 6 texts became 3 | We refuse to co-operate. At this level the psychological point matters more than the objec… | OUR ANSWER: refuse to co-operate. This move deliberately unbalances the position. Lakdawala's point is exactly this - against an opponent who wants ev… |

## Black Model Games: Caro-Kann: the Tartakower (3.Nc3)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 | text for the maker removed; 3 texts became none (they stood in the wrong course) | WELCOME TO YOUR BLACK REPERTOIRE. THE BIG IDEA: you answer everything with 1...c6. - Again… | - |
| 1.e4 c6 | 3 texts became one | AT THIS LEVEL YOUR OPPONENTS PREPARE. Everything in the first two courses stays correct. W… | Model games for your Black repertoire: strong players in exactly your seat. A repertoire teaches you the moves. A game teaches you what those moves ar… |
| 1.e4 c6 2.d4 d5 | text for the maker removed; 8 texts became 3 | Let's get to work. | Now White must decide what to do with the tension: - 3.e5, the Advance: by far the most common - 3.Nc3 or 3.Nd2, the Classical - 3.exd5, the Exchange,… |
| 1.e4 c6 2.d4 d5 3.Nc3 | shorter or clearer wording | A NOTE ON NAMES: the line we are about to play is called the Tartakower Variation, and als… | A NOTE ON NAMES: the line we are about to play is called the Tartakower Variation, and also the Korchnoi Variation or the Nimzowitsch. Same moves, dif… |
| 1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 | text for the maker removed | THE OTHER ROAD. Some students never warm to the Tartakower. They dislike the doubled pawns… | THE OTHER ROAD. Some players never warm to the Tartakower: they dislike the doubled pawns, or they want a structure with no long-term concession at al… |
| … .Bd3 Bxd3 10.Qxd3 e6 11.Bd2 Ngf6 12.O-O-O Be7 13.Ne4 O-O | shorter or clearer wording | CASTLING INTO THE STORM, PART TWO. Just as in the Meran (compare Game 01), this looks like… | CASTLING INTO THE STORM, PART TWO. Just as in the Meran , this looks like it hands White a free attack, but current theory rates Black's chances in th… |

## Black Model Games: Caro-Kann: the Advance (3.e5)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.d4 d5 3.e5 c5 | 4 texts became one | Our line, as before. Now the details. | OUR MOVE, AND THE HEART OF THIS COURSE. WHY WE PLAY IT: we head for a French pawn structure, but WITHOUT the bad bishop. In the French, Black's light-… |
| 1.e4 c6 2.d4 d5 3.e5 c5 4.c3 | text for the maker removed; 3 texts became one | The most natural move, and the one you will face most often. White props up d4. GOOD NEWS:… | The most natural move, and the one you will face most often. White props up d4. GOOD NEWS: this is exactly what we want. 4.c3 gives us a French struct… |
| 1.e4 c6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Be2 | shorter or clearer wording | THE PREPARED OPPONENT'S CHOICE. White avoids the immediate pin and hopes to steer our bish… | A clever move order. White wants to put us in a mild squeeze: he hopes to force our bishop to f5 rather than the square we really want, g4. |
| … c6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Be2 Bf5 6.Nf3 e6 7.O-O Bg4 | 5 texts became 3 | THE PARADOX AGAIN, and at this level you should be able to explain it rather than just pla… | THE PARADOX OF THIS LINE, and a move most players would never find. We move the bishop a second time, apparently losing a tempo. Lakdawala explains wh… |

## Black Model Games: Caro-Kann: the Panov (2.c4)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.c4 d5 3.exd5 Nf6 4.d4 cxd5 5.Nc3 e6 | 3 texts became 2 | OUR CHOICE, and the one Lakdawala recommends. WHY THIS SUITS YOU: the structure that follo… | OUR CHOICE, and the one Lakdawala recommends. WHY THIS SUITS YOU: the structure that follows is a Queen's-Gambit type position with pawns on c6 or c5,… |
| 1.e4 c6 2.c4 d5 3.exd5 Nf6 4.d4 cxd5 5.Nc3 e6 6.Nf3 Bb4 | 4 texts became 3 | The main tabiya. Lakdawala notes that many students dislike facing the Panov, because the … | The main tabiya. Lakdawala notes that many players dislike facing the Panov, because the positions are more open than elsewhere in the Caro-Kann. HIS … |
| … c6 2.c4 d5 3.exd5 Nf6 4.d4 cxd5 5.Nc3 e6 6.Nf3 Bb4 7.Bd2 | text for the maker removed | The source game's main try, though objectively one of White's less testing options, since … | Objectively one of White's less testing options, since the bishop usually needs to move a second time later. |

## Black Model Games: Caro-Kann: the King’s Indian Attack (2.d3)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.d3 d5 3.Nd2 e5 | 3 texts became 2 | GRAB THE CENTRE IMMEDIATELY - the single most important idea in this whole lesson. Do not … | THE CORE PRINCIPLE against the King's Indian Attack set-up, wherever you meet it in this repertoire: if White declines to contest the centre, take it … |
| 1.e4 c6 2.d3 d5 3.Nd2 e5 4.Ngf3 Bd6 | text for the maker removed | Covers e5, prepares quick development, and eyes h2 later - the same idea as our bishop on … | Developing actively and preparing quick kingside castling - there is no need for special measures against the King's Indian Attack once Black already … |
| … Nd2 e5 4.Ngf3 Bd6 5.Qe2 Qe7 6.d4 exd4 7.exd5 cxd5 8.Nxd4 | shorter or clearer wording | EXCERPT NOTE: this reaches a normal isolani middlegame, transposing in spirit to structure… | This reaches a normal middlegame with an isolated pawn, like the ones you know from the Panov. The same plans (pressure down the c- and e-files, tradi… |

## Vienna & 1.e4: 2.Nc3 Nc6 3.Bc4 Nf6 4.d3 (4...h6, 4...d6, 4...Be7)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 e5 2.Nc3 Nc6 3.Bc4 Nf6 4.d3 h6 5.f4 | standard sentence replaced by what the move does | This is the Bishops Opening Berlin Vienna Hybrid Variation. I met this position 20 times i… | I had this position 20 times in my own games, and this is what I play. It hits the pawn on e5 and asks the centre a question. Stockfish says: you are … |
| 1.e4 e5 2.Nc3 Nc6 3.Bc4 Nf6 4.d3 d6 5.f4 | standard sentence replaced by what the move does | This is the Bishops Opening Berlin Vienna Hybrid Variation. I met this position 10 times i… | I had this position 10 times in my own games, and this is what I play. It hits the pawn on e5 and asks the centre a question. Stockfish says: equal (+… |
| 1.e4 e5 2.Nc3 Nc6 3.Bc4 Nf6 4.d3 Be7 5.f4 | standard sentence replaced by what the move does | This is the Bishops Opening Berlin Vienna Hybrid Variation. I met this position 9 times in… | I had this position 9 times in my own games, and this is what I play. It hits the pawn on e5 and asks the centre a question. Stockfish says: equal (+0… |

## Vienna & 1.e4: Vienna: 2.Nc3 Nc6 3.Bc4 Nf6 4.d3 Na5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … .Bc4 Nf6 4.d3 Na5 5.Qf3 Nxc4 6.dxc4 d6 7.Bg5 Be7 8.O-O-O | honest note: Stockfish knows a stronger move | - | Careful: here Black has 8...Bg4. The bishop hits your queen and the rook on d1 behind her, and you lose the exchange. Stronger is 8.Nge2 first, and ca… |

## Vienna & 1.e4: Vienna: 2.Nc3 Nc6 3.Bc4 (3...Bc5)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 e5 2.Nc3 Nc6 3.Bc4 Bc5 | shorter or clearer wording | This is called the copycat: Black is mirroring our moves, which happens a lot on the lower… | This is called the copycat: Black is mirroring our moves, which happens a lot on the lower end of the Elo ladder, but it’s actually very good for us. … |

## Vienna & 1.e4: 2.Nc3 Nc6 3.Bc4 (3...d6, 3...Bb4, 3...h6)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 e5 2.Nc3 Nc6 3.Bc4 d6 4.d3 | standard sentence replaced by what the move does | This is the Vienna Game Max Lange Defense. I met this position 25 times in my own games. T… | I had this position 25 times in my own games, and this is what I play. It opens the diagonal for the bishop on c1. Stockfish says: equal (+0.2). |
| 1.e4 e5 2.Nc3 Nc6 3.Bc4 Bb4 4.Qg4 | standard sentence replaced by what the move does | This is the Vienna Game Max Lange Defense. I met this position 21 times in my own games. T… | I had this position 21 times in my own games, and this is what I play. It attacks the pawn on g7, which has no guard. Stockfish says: you are slightly… |
| 1.e4 e5 2.Nc3 Nc6 3.Bc4 h6 4.d3 | standard sentence replaced by what the move does | This is the Vienna Game Max Lange Defense. I met this position 10 times in my own games. T… | I had this position 10 times in my own games, and this is what I play. It opens the diagonal for the bishop on c1. Stockfish says: you are slightly be… |

## Vienna & 1.e4: Vienna: 2.Nc3 Nf6 3.f4 exf4

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 | shorter or clearer wording | take the center | Take the center. |
| 1.e4 e5 2.Nc3 | shorter or clearer wording | The vienna | The Vienna. |
| 1.e4 e5 2.Nc3 Nf6 3.f4 exf4 4.e5 Ng8 5.Nf3 g5 6.d4 | standard sentence replaced by what the move does | This is the Vienna Game Falkbeer Vienna Gambit. I met this position 6 times in my own game… | I had this position 6 times in my own games, and this is what I play. It takes its share of the centre. It also opens the diagonal for the bishop on c… |
| … .Qh5 Ng6 13.Nd5 Ncxe5 14.dxe5 Bc5+ 15.Kh1 Kg7 16.Rf6 Rh8 | shorter or clearer wording | This is a slightly more difficult line than Re8. Here Black threatens the queen, so we hav… | This is a slightly more difficult line than Re8. Here Black threatens the queen, so we have to sacrifice the rook so that it comes with check, instead… |
| … 13.Nd5 Ncxe5 14.dxe5 Bc5+ 15.Kh1 Kg7 16.Rf6 Rh8 17.Rxg6+ | shorter or clearer wording | This sacrifice works because it comes with check and it opens the f-file for our second ro… | This sacrifice works because it comes with check and it opens the f-file for our second rook. As long as you remember that you still have a rook hidin… |
| 1.e4 e5 2.Nc3 Nf6 3.f4 exf4 4.e5 Qe7 5.Qe2 | shorter or clearer wording | This move unpins, attacks the knight, and prepares queenside castling, a very solid idea, … | This move unpins, attacks the knight, and prepares queenside castling, a very solid idea, even though it does block our light-squared bishop. |

## Vienna & 1.e4: Vienna: 2.Nc3 Nf6 3.f4 d6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … 5 2.Nc3 Nf6 3.f4 d6 4.Nf3 Nc6 5.Bb5 Bg4 6.h3 Bxf3 7.Qxf3 | shorter or clearer wording | We are trying to damage his pawn structure again. ​ | We are trying to damage his pawn structure again. |
| … xf3 7.Qxf3 Be7 8.Bxc6+ bxc6 9.fxe5 dxe5 10.O-O O-O 11.d3 | chess mistake corrected | His pawn structure is bad, so this position is winning for us in the long run. His only re… | His pawn structure is bad, so in the long run this position is better for us. His only real plan is c5 and then c4 to trade one weakness, but after b3… |
| … 2.Nc3 Nf6 3.f4 d6 4.Nf3 Nc6 5.Bb5 Be7 6.fxe5 dxe5 7.Nxe5 | shorter or clearer wording | Put preasure on the pinned piece, he will have to give us the bishop pair and we won a paw… | Put pressure on the pinned piece: he will have to give us the bishop pair and we won a pawn. |
| … 5 2.Nc3 Nf6 3.f4 d6 4.Nf3 Bg4 5.h3 Bxf3 6.Qxf3 Nc6 7.Bb5 | shorter or clearer wording | We are trying to damage his pawn structure again. ​ | We are trying to damage his pawn structure again. |
| … Nf6 3.f4 d6 4.Nf3 Bg4 5.h3 Bxf3 6.Qxf3 exf4 7.d4 g5 8.e5 | shorter or clearer wording | We attack the knight, but even worse, who is defending the b‑pawn? ​ | We attack the knight, but even worse, who is defending the b-pawn? |
| … xf3 6.Qxf3 exf4 7.d4 g5 8.e5 dxe5 9.dxe5 Nfd7 10.Qxb7 c6 | shorter or clearer wording | It looks like he is trying to trap our queen with Qxa8 Qc7, ... Nb6. | It looks like he is trying to trap our queen: Qxa8 Qc7, and then …Nb6. |
| … 4 g5 8.e5 dxe5 9.dxe5 Nfd7 10.Qxb7 c6 11.Qxa8 Qc7 12.Ba6 | shorter or clearer wording | Our idea is Ba6 Nb6, Qb7. ​ | Our idea is Ba6 Nb6, Qb7. |
| …  c6 11.Qxa8 Qc7 12.Ba6 Nc5 13.Bb5 cxb5 14.O-O Nd7 15.Qe4 | shorter or clearer wording | We are up the exchange and have a queenside majority. This is a winning position without a… | We are up the exchange and have a queenside majority. This is a winning position without a win condition. To create a win condition, we have to activa… |
| 1.e4 e5 2.Nc3 Nf6 3.f4 d6 4.Nf3 Bg4 5.h3 Bd7 | shorter or clearer wording | This wastes a move; he could have gone Bd7 in one go and not allowed us to improve our h‑p… | This wastes a move; he could have gone Bd7 in one go and not allowed us to improve our h-pawn for free. |
| …  e5 2.Nc3 Nf6 3.f4 d6 4.Nf3 Bg4 5.h3 Bd7 6.Bc4 Nc6 7.Ng5 | shorter or clearer wording | Beautiful move: we attack the f7 pawn, and the only way to defend it is to move his bishop… | Beautiful move: we attack the f7 pawn, and the only way to defend it is to move his bishop a third time and allow us to trade it off. That gives us an… |
| … .Ng5 Be6 8.Bxe6 fxe6 9.Nxe6 Qe7 10.Nxf8 Rxf8 11.O-O exf4 | shorter or clearer wording | You could take back and be slightly better, but I recommend a sharper line that you’ll hav… | You could take back and be slightly better, but I recommend a sharper line that you’ll have to learn. It gives you a bigger advantage and also makes y… |
| … e3 16.Bxe3 Qxe3+ 17.Qxe3+ fxe3 18.Rae1 Rxf1+ 19.Kxf1 Kd7 | shorter or clearer wording | This will probably liquidate into a king‑and‑pawn endgame where we’re simply up a pawn and… | This will probably liquidate into a king-and-pawn endgame where we’re simply up a pawn and have the more active king. Positions like that should be wi… |
| … Rae1 Qxe2 18.Rxe2+ Kd8 19.Bxd6 cxd6 20.Bxa6 bxa6 21.Rxf7 | shorter or clearer wording | Trade everything off like this to damage his structure. Now we are up a pawn and have an a… | Trade everything off like this to damage his structure. Now we are up a pawn and have an activity lead. If you know me as a teacher, this is the point… |
| … f6 3.f4 d6 4.Nf3 Bg4 5.h3 Bd7 6.Bc4 Be6 7.Bxe6 fxe6 8.d4 | shorter or clearer wording | This move looks weird at first, but when you’re up in activity you should strike in the ce… | This move looks weird at first, but when you’re up in activity you should strike in the center. We have two knights developed against his one, plus a … |
| …  fxe6 8.d4 exf4 9.Bxf4 Be7 10.Ng5 Qd7 11.e5 dxe5 12.dxe5 | shorter or clearer wording | Usually you should never trade queens when you’re attacking or have a big lead in developm… | Usually you should never trade queens when you’re attacking or have a big lead in development. But here, if our opponent takes, the queen trade comes … |
| …  13.Nxd5 Qxd5 14.Qxd5 exd5 15.Ne6 Kd7 16.Nxg7 Rg8 17.e6+ | shorter or clearer wording | This is a beautiful in‑between move: yes, our knight is hanging, but we first win a tempo … | This is a beautiful in-between move: yes, our knight is hanging, but we first win a tempo before recapturing. |
| 1.e4 e5 2.Nc3 Nf6 3.f4 d6 4.Nf3 exf4 5.d4 Qe7 | shorter or clearer wording | attacks the e-pawn. | Attacks the e-pawn. |
| … 4 Qe7 6.Bd3 Nxe4 7.Nxe4 d5 8.O-O dxe4 9.Bxe4 Qxe4 10.Re1 | shorter or clearer wording | woeps! | Whoops! |
| 1.e4 e5 2.Nc3 Nf6 3.f4 d6 4.Nf3 exf4 5.d4 Nh5 6.Nd5 | shorter or clearer wording | Put more pressure on the f‑pawn; this is another sharp variation you really have to know. | Put more pressure on the f-pawn; this is another sharp variation you really have to know. |
| 1.e4 e5 2.Nc3 Nf6 3.f4 d6 4.Nf3 Nbd7 5.d4 | standard sentence replaced by what the move does | This is the Vienna Game Falkbeer Vienna Gambit. I met this position 5 times in my own game… | I had this position 5 times in my own games. This is Stockfish's first choice. It hits the pawn on e5 and asks the centre a question. It takes care of… |

## Vienna & 1.e4: Vienna: 2.Nc3 Nf6 3.f4 Nc6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 e5 2.Nc3 Nf6 3.f4 Nc6 | shorter or clearer wording | It looks like a logical, principled move, “develop knights before bishops,” right? Wrong. … | It looks like a logical, principled move, “develop knights before bishops,” right? Wrong. In this specific position it’s already almost lost (+1.6), a… |
| … f6 3.f4 Nc6 4.fxe5 Nxe5 5.d4 Nc6 6.e5 Ng8 7.Nf3 Bb4 8.d5 | standard sentence replaced by what the move does | This is the Vienna Game Falkbeer Vienna Gambit. I met this position 6 times in my own game… | I had this position 6 times in my own games. This is Stockfish's first choice. The pawn kicks the knight on c6. It says: you are winning (+3.3). |
| … 4.fxe5 Nxe5 5.d4 Nc6 6.e5 Ng8 7.Nf3 d6 8.Bb5 dxe5 9.Nxe5 | shorter or clearer wording | Put Pressure the pinned piece. PP on the PP. | Put Pressure on the Pinned Piece: PP on the PP. |
| 1.e4 e5 2.Nc3 Nf6 3.f4 Nc6 4.fxe5 Nxe5 5.d4 Neg4 6.e5 | shorter or clearer wording | ince the knights are defending each other, you just have to remove one to win the other. | Since the knights are defending each other, you just have to remove one to win the other. |

## Vienna & 1.e4: Vienna: 2.Nc3 Nf6 3.f4 d5 4.fxe5 Nxe4 5.Qf3 Nxc3

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 e5 2.Nc3 Nf6 3.f4 d5 | shorter or clearer wording | This is the main line: a bit complicated but it still gets us into nice, easy-to-play posi… | This is the main line: a bit complicated but it still gets us into nice, easy-to-play positions, just a bit sharp. There is no need to learn this unde… |
| 1.e4 e5 2.Nc3 Nf6 3.f4 d5 4.fxe5 Nxe4 5.Qf3 Nxc3 6.bxc3 | shorter or clearer wording | You can take back with the d‑pawn, but let’s follow some traditional wisdom and take towar… | You can take back with the d-pawn, but let’s follow some traditional wisdom and take towards the center. We have an easy plan to play d4, develop ever… |
| 1.e4 e5 2.Nc3 Nf6 3.f4 d5 4.fxe5 Nxe4 5.Qf3 Nxc3 6.bxc3 Nc6 | shorter or clearer wording | this doesn't stop d4. | This doesn't stop d4. |
| … 2.Nc3 Nf6 3.f4 d5 4.fxe5 Nxe4 5.Qf3 Nxc3 6.bxc3 Be6 7.d4 | standard sentence replaced by what the move does | This is the Vienna Game Main Line Paulsen Attack. I met this position 5 times in my own ga… | I had this position 5 times in my own games, and this is what I play. It takes its share of the centre. It also opens the diagonal for the bishop on c… |
| … 2.Nc3 Nf6 3.f4 d5 4.fxe5 Nxe4 5.Qf3 Nxc3 6.bxc3 Be7 7.d4 | shorter or clearer wording | he didnt stop d4 so we play it, all other moves are just development. Learn how, where, an… | He didn’t stop d4, so we play it. All other moves are just development. Learn how, where, and in what order you should develop, and you are golden. I … |

## Vienna & 1.e4: Vienna: 2.Nc3 Nf6 3.f4 d5 4.fxe5 Nxe4 5.Qf3 f5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … Nc3 Nf6 3.f4 d5 4.fxe5 Nxe4 5.Qf3 f5 6.d3 Nxc3 7.bxc3 d4 | shorter or clearer wording | tricky line, dont take. | Tricky line: don’t take. |
| … 4.fxe5 Nxe4 5.Qf3 f5 6.d3 Nxc3 7.bxc3 d4 8.Qg3 Nc6 9.Be2 | shorter or clearer wording | Our light‑squared bishop will be stuck behind our pawns forever, so it makes a lot of sens… | Our light-squared bishop will be stuck behind our pawns forever, so it makes a lot of sense to trade it off first. |
| … g6 10.Bf3 dxc3 11.Bxc6+ bxc6 12.Nf3 Be6 13.h4 Qd7 14.Rb1 | honest note: Stockfish knows a stronger move | - | Stronger here: 14.Be3, so that the bishop cannot come to c5. After 14.Rb1 Bc5 Black is better. |

## Vienna & 1.e4: Vienna: 2.Nc3 Nf6 3.f4 d5 4.fxe5 Nxe4 5.Qf3 Nc6 6.Bb5 Nxc3

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … .Nc3 Nf6 3.f4 d5 4.fxe5 Nxe4 5.Qf3 Nc6 6.Bb5 Nxc3 7.dxc3 | shorter or clearer wording | Now we have to take with the d‑pawn, because we need to castle quickly to the queenside. | Now we have to take with the d-pawn, because we need to castle quickly to the queenside. |

## Vienna & 1.e4: Vienna: 2.Nc3 Nf6 3.f4 d5 4.fxe5 Nxe4 5.Qf3 Nc6 6.Bb5 (6...f5)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 e5 2.Nc3 Nf6 3.f4 d5 4.fxe5 Nxe4 5.Qf3 Nc6 6.Bb5 f5 | shorter or clearer wording | Yes, this kind of wastes a tempo, but we will still get an awesome position. All other mov… | Yes, this kind of wastes a tempo, but we will still get an awesome position. All other moves will be development, and then a sample line on how to use… |
| … e5 2.Nc3 Nf6 3.f4 d5 4.fxe5 Nxe4 5.Qf3 Nc6 6.Bb5 f5 7.d3 | shorter or clearer wording | Yes, this kind of wastes a tempo, but we will still get an awesome position. All other mov… | Yes, this kind of wastes a tempo, but we will still get an awesome position. All other moves will be development, and then a sample line on how to use… |

## Vienna & 1.e4: 2.Nc3 Nf6 3.f4 (3...Bc5, 3...Bb4)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 e5 2.Nc3 Nf6 3.f4 Bb4 4.fxe5 | standard sentence replaced by what the move does | This is the Vienna Game Falkbeer Vienna Gambit. I met this position 5 times in my own game… | I had this position 5 times in my own games, and this is what I play. It takes the pawn on e5. The pawn kicks the knight on f6. Stockfish says: you ar… |
| 1.e4 e5 2.Nc3 Nf6 3.f4 Bc5 4.fxe5 | standard sentence replaced by what the move does | This is the Vienna Game Falkbeer Vienna Gambit. I met this position 6 times in my own game… | I had this position 6 times in my own games, and this is what I play. It takes the pawn on e5. The pawn kicks the knight on f6. Stockfish says: you ar… |

## Vienna & 1.e4: Vienna: 2.Nc3 d6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … 6 3.Bc4 Nf6 4.d3 Be7 5.f4 exf4 6.Bxf4 O-O 7.Nf3 Bg4 8.h3 | shorter or clearer wording | All of these moves should come very naturally and without a thought; this is all pure Vien… | All of these moves should come very naturally and without a thought; this is all pure Vienna-like development. |
| …  5.f4 exf4 6.Bxf4 O-O 7.Nf3 Bg4 8.h3 Bh5 9.g4 Bg6 10.Qe2 | shorter or clearer wording | Here we have the simple plan of queenside castling and pawn‑storming him. I wouldn’t be af… | Here we have the simple plan of queenside castling and pawn-storming him. I wouldn’t be afraid of playing O-O-O followed by h4 and h5, even if it mean… |
| …  6.Bxf4 O-O 7.Nf3 Bg4 8.h3 Bh5 9.g4 Bg6 10.Qe2 Nc6 11.a3 | shorter or clearer wording | This move pacifies the knight and makes sure that Ka5 can be met with Ba2. It is not the m… | This move pacifies the knight and makes sure that Na5 can be met with Ba2. It is not the most aggressive line, but a crucial one for our devious conti… |
| … 8.h3 Bh5 9.g4 Bg6 10.Qe2 Nc6 11.a3 a6 12.O-O-O b5 13.Bb3 | shorter or clearer wording | We put our bishop on b3 instead of a2 because we are provoking Na5; it looks like we waste… | We put our bishop on b3 instead of a2 because we are provoking Na5; it looks like we waste a tempo, but in reality the knight lands badly on the rim i… |
| … h5 18.Bd2 Nxb4 19.Bc4 c6 20.Rdg1 d5 21.exd5 cxd5 22.Nxd5 | shorter or clearer wording | Very difficult to spot, but you can sac your knight and there is no way for Black not to l… | Very difficult to spot, but you can sac your knight and there is no way for Black not to lose a piece back. Go through all of the sample lines until y… |
| … 23.Ne5 Rc8 24.Nxg6 fxg6 25.Qe6+ Kh7 26.Qxd5 Qxd5 27.Bxd5 | shorter or clearer wording | We are up a pawn, have the bishop pair, and a better structure. This is easy: we can eithe… | We are up a pawn, have the bishop pair, and a better structure. This is easy: we can either keep attacking to win more, trade down or create additiona… |
| … 9.g4 Bg6 10.Qe2 Nc6 11.a3 Na5 12.Ba2 c5 13.h4 Nxg4 14.h5 | shorter or clearer wording | Woeps! | Whoops! |
| 1.e4 e5 2.Nc3 d6 3.Bc4 Nf6 4.d3 Be7 5.f4 O-O 6.Nf3 Nc6 7.f5 | shorter or clearer wording | Our plan is to start a pawn storm, and that’s exactly why we just locked the center: an at… | Our plan is to start a pawn storm, and that’s exactly why we just locked the center: an attack on the side is strongest when the center is closed or f… |
| … 6 4.d3 Be7 5.f4 O-O 6.Nf3 Nc6 7.f5 Na5 8.Bg5 Nxc4 9.dxc4 | shorter or clearer wording | Yes, we doubled our pawn structure, and before reading the explanation you should first th… | Yes, we doubled our pawn structure, and before reading the explanation you should first think why this might actually be good. Once you’ve thought abo… |
| … 3.Rxd7+ Ke8 24.Qxf6 Kxd7 25.Qe6+ Kd8 26.Qg8+ Kd7 27.Qxb8 | shorter or clearer wording | To sac your rook five moves ago, you need to know that the idea of taking the queen and th… | To sac your rook five moves ago, you need to know that the idea of taking the queen and then trapping the rook even exists in the position; you won’t … |
| … .Nxc6+ bxc6 16.a3 Bxc3+ 17.bxc3 Nd5 18.Be5 Rhf8 19.O-O-O | shorter or clearer wording | We have a bishop‑for‑knight advantage and we are up two pawns; we don’t have a concrete wi… | We have a bishop-for-knight advantage and we are up two pawns; we don’t have a concrete win yet, but the plan is simple: activate all your pieces and … |
| … d5 cxd5 8.Bb3 Bb4 9.Qe2+ Be6 10.Nf3 O-O 11.O-O d4 12.Ne4 | shorter or clearer wording | We have very active pieces and open lines; just don’t blunder your rooks on e1 and calmly … | We have very active pieces and open lines; just don’t blunder your rooks on e1 and calmly pile up on the isolated d-pawn. Use your rooks and minor pie… |
| … f4 exf4 6.Bxf4 d5 7.exd5 cxd5 8.Bb3 d4 9.Qe2+ Be7 10.Ne4 | shorter or clearer wording | You are safe and have very active pieces; keep developing and increasing pressure on the i… | You are safe and have very active pieces; keep developing and increasing pressure on the isolated d-pawn. You can castle either way, but since we alre… |
| 1.e4 e5 2.Nc3 d6 3.Bc4 c6 4.d3 b5 5.Bb3 a5 6.a4 b4 7.Nce2 | shorter or clearer wording | Black has locked the center, so we have to develop our pieces in a slightly cagey, flexibl… | Black has locked the center, so we have to develop our pieces in a slightly cagey, flexible way, but it’s totally fine. He will always keep the …d5 pa… |
| 1.e4 e5 2.Nc3 d6 3.Bc4 Nc6 4.d3 | standard sentence replaced by what the move does | This is the Bishops Opening Berlin Vienna Hybrid Variation. I met this position 5 times in… | I had this position 5 times in my own games, and this is what I play. It opens the diagonal for the bishop on c1. Stockfish says: equal (+0.1). |
| 1.e4 e5 2.Nc3 d6 3.Bc4 Be6 4.Bxe6 | standard sentence replaced by what the move does | This is the Vienna Game. I met this position 8 times in my own games. This is my own move … | I had this position 8 times in my own games, and this is what I play. It trades the bishops on e6. Stockfish says: equal (+0.3). |
| 1.e4 e5 2.Nc3 d6 3.Bc4 f5 4.exf5 Bxf5 5.Nf3 | shorter or clearer wording | You probably thought about going d3 and f4, leading to a Vienna‑esque structure, but in th… | You probably thought about going d3 and f4, leading to a Vienna-esque structure, but in this position we actually have something even better than the … |
| … 5 2.Nc3 d6 3.Bc4 f5 4.exf5 Bxf5 5.Nf3 Nf6 6.O-O Nc6 7.d4 | shorter or clearer wording | We have more development and his king is still in the center, so we should strike the cent… | We have more development and his king is still in the center, so we should strike the center open. When you’re ahead in development against an uncastl… |

## Vienna & 1.e4: Vienna: 2.Nc3 Bc5 3.Bc4 (3...d6)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| …  2.Nc3 Bc5 3.Bc4 d6 4.Na4 Bb6 5.Nxb6 axb6 6.d3 Nc6 7.Ne2 | shorter or clearer wording | This move stops Nd4 but keeps the f‑pawn mobile, so we still have the option to launch f‑p… | This move stops Nd4 but keeps the f-pawn mobile, so we still have the option to launch f-pawn breaks or kingside expansion later. |

## Vienna & 1.e4: Vienna: 2.Nc3 Bc5 3.Bc4 Nc6 4.Qg4 Qf6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 e5 2.Nc3 Bc5 3.Bc4 Nc6 | shorter or clearer wording | This is called the copycat: Black is mirroring our moves, which happens a lot on the lower… | This is called the copycat: Black is mirroring our moves, which happens a lot on the lower end of the Elo ladder, but it’s actually very good for us. … |

## Vienna & 1.e4: Bishops Boi: 2.Nc3 Bc5 3.Bc4 Qf6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 e5 2.Nc3 Bc5 3.Bc4 Qf6 4.Nf3 | standard sentence replaced by what the move does | This is the Bishops Opening Boi Variation. I met this position 5 times in my own games. Th… | I had this position 5 times in my own games, and this is what I play. It develops the knight and keeps an eye on d4 and e5. Stockfish says: you are be… |

## Vienna & 1.e4: 2.Nc3 (2...c6, 2...Qf6, 2...a6, 2...f5, 2...Qh4)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 e5 2.Nc3 c6 3.d4 | standard sentence replaced by what the move does | This is the Vienna Game. I met this position 37 times in my own games. This is my own move… | I had this position 37 times in my own games, and this is what I play. It hits the pawn on e5, which has no guard. Stockfish says: you are slightly be… |
| 1.e4 e5 2.Nc3 Qf6 3.d4 | standard sentence replaced by what the move does | This is the Vienna Game. I met this position 22 times in my own games. This is Stockfish's… | I had this position 22 times in my own games. This is Stockfish's first choice. It hits the pawn on e5 and asks the centre a question. It says: you ar… |
| 1.e4 e5 2.Nc3 f5 3.exf5 | standard sentence replaced by what the move does | This is the Vienna Game. I met this position 6 times in my own games. This is my own move … | I had this position 6 times in my own games, and this is what I play. It takes the pawn on f5. Stockfish says: you are winning (+2.0). |
| 1.e4 e5 2.Nc3 a6 3.Nf3 | standard sentence replaced by what the move does | This is the Vienna Game. I met this position 9 times in my own games. This is Stockfish's … | I had this position 9 times in my own games. This is Stockfish's first choice. It attacks the pawn on e5, which has no guard. It says: you are slightl… |
| 1.e4 e5 2.Nc3 Qh4 3.Nf3 | standard sentence replaced by what the move does | This is the Vienna Game. I met this position 5 times in my own games. This is my own move … | I had this position 5 times in my own games, and this is what I play. It attacks the queen on h4. Stockfish says: you are winning (+2.7). |

## Vienna & 1.e4: Vienna: 2.Nc3 Bb4

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| …  Bb4 3.d4 exd4 4.Qxd4 Bxc3+ 5.Qxc3 Nf6 6.Be3 Nxe4 7.Qe5+ | shorter or clearer wording | woeps! | Whoops! |

## Vienna & 1.e4: Sicilian 2.a3: 2.a3 Nc6 3.b4 cxb4 4.axb4 Nxb4 5.c3 Nc6 6.d4 d5 7.exd5 Qxd5 8.Na3 e5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … 4 5.c3 Nc6 6.d4 d5 7.exd5 Qxd5 8.Na3 e5 9.Nb5 Bd6 10.Bc4 | shorter or clearer wording | A very special and tricky variation, where we pose so many threats that we can sac the bis… | A very special and tricky variation, where we pose so many threats that we can sac the bishop and the g2 pawn, and even allow our rook to be taken. Ev… |
| … b4 5.c3 Nc6 6.d4 d5 7.exd5 Qxd5 8.Na3 e5 9.Nb5 Qd8 10.d5 | shorter or clearer wording | This is one of the most popular lines, but it completely loses. There are a couple of vari… | This is one of the most popular lines, but it completely loses. There are a couple of variations, but in most of them we just win a queen, if not chec… |

## Vienna & 1.e4: Sicilian 2.a3: 2.a3 Nc6 3.b4 cxb4 4.axb4 Nxb4 5.c3 Nc6 6.d4 d5 7.exd5 Qxd5 8.Na3 Nf6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| …  cxb4 4.axb4 Nxb4 5.c3 Nc6 6.d4 d5 7.exd5 Qxd5 8.Na3 Nf6 | shorter or clearer wording | We will get a crushing attack here; the position is basically lost for Black if you know y… | We will get a crushing attack here; the position is basically lost for Black if you know your lines. |

## Vienna & 1.e4: Sicilian 2.a3: 2.a3 Nc6 3.b4 cxb4 4.axb4 Nxb4 5.c3 Nc6 6.d4 d5 7.exd5 Qxd5 8.Na3 (8...Qa5,

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| …  cxb4 4.axb4 Nxb4 5.c3 Nc6 6.d4 d5 7.exd5 Qxd5 8.Na3 Qa5 | shorter or clearer wording | This is the top engine move, but it’s very unnatural; if your opponent finds it, they are … | This is the top engine move, but it’s very unnatural; if your opponent finds it, they are either lucky, cheating, or very well prepared. A truly well-… |

## Vienna & 1.e4: Sicilian 2.a3: 2.a3 Nc6 3.b4 cxb4 4.axb4 Nxb4 5.c3 Nc6 6.d4 d5 7.exd5 Qxd5 8.Na3 e6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … b4 5.c3 Nc6 6.d4 d5 7.exd5 Qxd5 8.Na3 e6 9.Nb5 Qd8 10.d5 | shorter or clearer wording | e6 doesn’t stop us from going for d5, because of tactics. e6 doesn’t stop us from going fo… | e6 doesn’t stop us from going for d5, because of tactics. |

## Vienna & 1.e4: Sicilian 2.a3: 2.a3 Nc6 3.b4 cxb4 4.axb4 Nxb4 5.c3 Nc6 6.d4 e6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … c5 2.a3 Nc6 3.b4 cxb4 4.axb4 Nxb4 5.c3 Nc6 6.d4 e6 7.Nf3 | shorter or clearer wording | We have good development and a big center, so we are always looking to expand further in t… | We have good development and a big center, so we are always looking to expand further in the middle and either create some unique tactical threats or … |

## Vienna & 1.e4: Sicilian 2.a3: 2.a3 Nc6 3.b4 cxb4 4.axb4 Nxb4 5.c3 Nc6 6.d4 d6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … 4 4.axb4 Nxb4 5.c3 Nc6 6.d4 d6 7.d5 Nb8 8.Bb5+ Bd7 9.Bd3 | shorter or clearer wording | This looks weird at first, but the bishop is actually very misplaced, and the knight and r… | This looks weird at first, but the bishop is actually very misplaced, and the knight and rook behind it will be a headache to develop. That awkward pi… |
| … 6 6.d4 d6 7.d5 Nb8 8.Bb5+ Nd7 9.Nf3 a6 10.O-O Rb8 11.Bd3 | honest note: Stockfish knows a stronger move | - | Stronger here: 11.Bxd7+ Bxd7 12.e5, while the Black king is still in the center. After 11.Bd3 g6 Black gets his pieces out and keeps the extra pawn. |

## Vienna & 1.e4: Sicilian 2.a3: 2.a3 Nc6 3.b4 cxb4 4.axb4 Nxb4 5.c3 Nc6 6.d4 (6...g6, 6...e5)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c5 2.a3 Nc6 3.b4 cxb4 4.axb4 Nxb4 5.c3 Nc6 6.d4 g6 | shorter or clearer wording | This is the Accelerated Dragon structure that arises after Black accepts our gambit, We ca… | This is the Accelerated Dragon structure that arises after Black accepts our gambit. We can expand even further in the center and launch an attack, us… |
| … Nc6 3.b4 cxb4 4.axb4 Nxb4 5.c3 Nc6 6.d4 g6 7.d5 Ne5 8.f4 | shorter or clearer wording | Woeps. | Whoops. |

## Vienna & 1.e4: Sicilian 2.a3: 2.a3 Nc6 3.b4 cxb4 4.axb4 (4...e5, 4...d5)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … 4 6.c3 Ne6 7.Nf3 d6 8.Bc4 Nf6 9.d3 Be7 10.O-O O-O 11.Be3 | shorter or clearer wording | If Black doesn’t fully accept our gambit, we simply play b5 and reach a very comfortable p… | If Black doesn’t fully accept our gambit, we simply play b5 and reach a very comfortable position: we attack the knight, grab more central space, and … |
| 1.e4 c5 2.a3 Nc6 3.b4 cxb4 4.axb4 d5 | shorter or clearer wording | If Black doesn’t fully accept our gambit, we simply play b5 and reach a very comfortable p… | If Black doesn’t fully accept our gambit, we simply play b5 and reach a very comfortable position: we attack the knight, grab more central space, and … |

## Vienna & 1.e4: Sicilian 2.a3: 2.a3 Nc6 3.b4 e6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c5 2.a3 Nc6 3.b4 e6 | shorter or clearer wording | we simply play b5 and reach a very comfortable position: we attack the knight, grab more c… | We simply play b5 and reach a very comfortable position: we attack the knight, grab more central space, and just do our normal anti-Sicilian/Vienna se… |
| 1.e4 c5 2.a3 Nc6 3.b4 e6 4.b5 Nd4 5.c3 | shorter or clearer wording | Woeps. | Whoops. |

## Vienna & 1.e4: Sicilian 2.a3: 2.a3 e6 3.b4 d5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … b4 d5 4.exd5 exd5 5.Bb5+ Nd7 6.Qe2+ Be7 7.Bb2 Nf6 8.bxc5 | honest note: Stockfish knows a stronger move | - | Stronger here: 8.Bxf6 gxf6 9.Nc3, and the d5-pawn is weak. After 8.bxc5 O-O Black takes the pawn back and has the easier game. |

## Vienna & 1.e4: Sicilian 2.a3: 2.a3 e6 3.b4 (3...b6)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … c5 bxc5 5.Nf3 d5 6.exd5 exd5 7.Bb5+ Nd7 8.Qe2+ Be7 9.Bb2 | honest note: Stockfish knows a stronger move | - | Stronger here: 9.O-O, king first. After 9.Bb2 Black has 9...d4, and the bishop on b2 looks at a pawn. |

## Vienna & 1.e4: Sicilian 2.a3: 2.a3 g6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c5 2.a3 g6 | shorter or clearer wording | I love seeing this setup on the board. I live for these games against the Accelerated Drag… | I love seeing this setup on the board. I live for these games against the Accelerated Dragon. We go for a Vienna-type structure with central control a… |

## Vienna & 1.e4: Sicilian Mengarini: 2.a3 a6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c5 2.a3 a6 3.b4 | standard sentence replaced by what the move does | This is the Sicilian Defense Mengarini Variation. I met this position 6 times in my own ga… | I had this position 6 times in my own games, and this is what I play. It hits the pawn on c5, which has no guard. Stockfish says: equal (-0.2). |

## Vienna & 1.e4: Scandinavian: 1.e4 d5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 d5 2.exd5 Qxd5 3.Nf3 Qd8 4.d4 | standard sentence replaced by what the move does; text for the maker removed | This is the Scandinavian Defense Mieses Kotrc Variation. I met this position 9 times in my… | I had this position 9 times in my own games, and this is what I play. It takes its share of the centre. It also opens the diagonal for the bishop on c… |
| 1.e4 d5 2.exd5 Qxd5 3.Nf3 Nc6 4.Nc3 | standard sentence replaced by what the move does | This is the Nimzowitsch Defense Declined. I met this position 5 times in my own games. Thi… | I had this position 5 times in my own games, and this is what I play. It attacks the queen on d5. Stockfish says: you are slightly better (+0.8). |
| 1.e4 d5 2.exd5 Qxd5 3.Nf3 Bf5 4.Be2 | standard sentence replaced by what the move does; text for the maker removed | This is the Scandinavian Defense Mieses Kotrc Variation. I met this position 5 times in my… | I had this position 5 times in my own games, and this is what I play. It develops the bishop. Stockfish says: you are slightly better (+0.5). |
| 1.e4 d5 2.exd5 e6 3.dxe6 | standard sentence replaced by what the move does; text for the maker removed | This is the Scandinavian Defense Boehnke Gambit. I met this position 6 times in my own gam… | I had this position 6 times in my own games, and this is what I play. It takes the pawn on e6. Stockfish says: you are better (+1.2). |

## Vienna & 1.e4: French: Papa-Ticulat Gambit: 2.b3 d5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 e6 2.b3 | shorter or clearer wording | Against the French, we go for the Papa Ticulat Gambit. We sack a pawn, get insane developm… | Against the French, we go for the Papa Ticulat Gambit. We sac a pawn, get insane development, castle queenside super fast, and launch a strong kingsid… |
| … 1.d4 Kb2 42.d5 a4 43.d6 a3 44.d7 a2 45.d8=Q a1=Q 46.Qd4+ | honest note: Stockfish knows a stronger move | - | Stronger here: 46.Qd2+. It wins by force: 46...Kb1 47.Kb3, and Black cannot stop mate next to his king. After 46.Qd4+ Black can still hold with 46...K… |
| … b2 dxe4 4.Nc3 Nf6 5.Qe2 Qd4 6.f3 exf3 7.Nxf3 Qd8 8.O-O-O | shorter or clearer wording | Now we get basically the same position, except the weak e-pawn is gone. In return, we’ve d… | Now we get basically the same position, except the weak e-pawn is gone. In return, we’ve developed our knight, we’ve castled, and we have a semi-open … |
| 1.e4 e6 2.b3 d5 3.Bb2 dxe4 4.Nc3 Nf6 5.Qe2 b6 6.Nxe4 | standard sentence replaced by what the move does | This is the French Defense Horwitz Papa Ticulat Gambit. I met this position 5 times in my … | I had this position 5 times in my own games, and this is what I play. It takes the pawn on e4. Stockfish says: you are slightly better (+0.3). |
| 1.e4 e6 2.b3 d5 3.Bb2 c5 4.exd5 | standard sentence replaced by what the move does | This is the French Defense Horwitz Papa Ticulat Gambit. I met this position 13 times in my… | I had this position 13 times in my own games, and this is what I play. It takes the pawn on d5. Stockfish says: equal (+0.0). |
| …  6.Bb5 dxc3 7.Bxc6+ bxc6 8.dxc3 Qxd1+ 9.Kxd1 Nf6 10.Nbd2 | shorter or clearer wording | This is a really important move. It defends the e-pawn, but the deeper point is that it st… | This is a really important move. It defends the e-pawn, but the deeper point is that it stops c4, where he could even sac a pawn just to wreck our paw… |

## Vienna & 1.e4: 2.b3 (2...d6, 2...c5)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 e6 2.b3 c5 3.Bb2 | standard sentence replaced by what the move does | This is the Sicilian Defense Cowboy Attack. I met this position 7 times in my own games. T… | I had this position 7 times in my own games, and this is what I play. It develops the bishop and keeps an eye on d4 and e5. Stockfish says: equal (+0.… |
| 1.e4 e6 2.b3 d6 3.Bb2 | standard sentence replaced by what the move does | This is the French Defense Horwitz Attack. I met this position 10 times in my own games. T… | I had this position 10 times in my own games, and this is what I play. It develops the bishop and keeps an eye on d4 and e5. Stockfish says: equal (+0… |

## Vienna & 1.e4: Caro-Kann: Lanckriet System: 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.h3 e6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … O-O O-O 9.Re1 Qc7 10.Qe2 Nd7 11.Be3 Re8 12.Nbd2 a6 13.c4 | shorter or clearer wording | Yes, we did give ourselves an IQP again, but we’ll have a nice attack on the queenside. Th… | Yes, we did give ourselves an IQP again, but we’ll have a nice attack on the queenside. That’s a rare plan, but it exists, and it’s one you need to un… |
| … Bb4 15.Rec1 Nf6 16.Nfe5 Rd8 17.a3 Be7 18.Nxc6 bxc6 19.b4 | shorter or clearer wording | If your opponent has weaknesses, make sure they can’t trade them off, that’s why we play b… | If your opponent has weaknesses, make sure they can’t trade them off, that’s why we play b4, to stop c5. |

## Vienna & 1.e4: Caro-Kann: Lanckriet System: 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.h3 e5

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.d4 | shorter or clearer wording | take the whole center if given to you | Take the whole center when it is given to you. |
| 1.e4 c6 2.d4 d5 3.exd5 | shorter or clearer wording | Theoretically speaking, the advanced variation is the best, but your opponent will be very… | Theoretically speaking, the Advance Variation is the best, but your opponent will be very comfortable. We are smarter and play the Lanckriet System, w… |
| 1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 | shorter or clearer wording | Dont blunder your d poin. | Don’t blunder your d-pawn. |
| … 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.h3 e5 7.dxe5 Nxe5 8.Bc2 | shorter or clearer wording | Dont give away your bishop, nor allow Bf5. | Don’t give away your bishop, and don’t allow Bf5. |
| …  Nxe5 8.Bc2 Bc5 9.Nf3 Nxf3+ 10.Qxf3 O-O 11.O-O h6 12.Nd2 | shorter or clearer wording | develop a piece (plan 0) | Develop a piece (plan 0). |
| … Nxf3+ 10.Qxf3 O-O 11.O-O h6 12.Nd2 Re8 13.Nb3 Bb6 14.Rd1 | shorter or clearer wording | Plan 1 and 2 | Plan 1 and plan 2 at once: freeze the d-pawn, and attack it. |
| … xf3 O-O 11.O-O h6 12.Nd2 Re8 13.Nb3 Bb6 14.Rd1 a5 15.Nd4 | shorter or clearer wording | Plan 1 | Plan 1: keep the d-pawn frozen. |
| … 4 19.Rad1 Ra6 20.Nf5 Bxe3 21.Rxe3 Bxf5 22.Qxf5 g6 23.Qg4 | shorter or clearer wording | Most active square for our queen. Attacking the h6 pawn was possible, but that would be a … | Most active square for our queen. Attacking the h6 pawn was possible, but that would be a useless dopamine move, since …h5, …Ng5, and …Kg7 can all def… |
| … 5 8.Bc2 Bc5 9.Nf3 Nxf3+ 10.Qxf3 O-O 11.O-O d4 12.Rd1 Qb6 | shorter or clearer wording | Only move that doesnt just lose the pawn. | The only move that doesn’t just lose the pawn. |
| … Nxf3+ 10.Qxf3 O-O 11.O-O d4 12.Rd1 Qb6 13.b4 Be7 14.Rxd4 | shorter or clearer wording | Take with the rook, dont damage your stucture. | Take with the rook, don’t damage your structure. |
| …  7.dxe5 Nxe5 8.Bc2 Bc5 9.Nf3 Nxf3+ 10.Qxf3 d4 11.O-O O-O | shorter or clearer wording | Only move to survive; any other move loses to Re1 or cxd4, which both lead to a lot of act… | Only move to survive; any other move loses to Re1 or cxd4, which both lead to a lot of activity and leave the Black king stuck in the center. |
| …  12.O-O Bxe5 13.Bxe5 Rxe5 14.Nd2 Bf5 15.Bxf5 Rxf5 16.Nf3 | shorter or clearer wording | Plan 1 | Plan 1: keep the d-pawn frozen. |
| …  5.c3 Nf6 6.h3 e5 7.dxe5 Nxe5 8.Bc2 Qe7 9.Ne2 Be6 10.Nd4 | shorter or clearer wording | Plan1 | Plan 1: keep the d-pawn frozen. |
| … Qxd4 15.Bxd4 f6 16.Nd2 Kf7 17.Nf3 Nc5 18.Bc2 Be7 19.Rfe1 | shorter or clearer wording | Plan 0 | Plan 0: develop. |
| … 7 17.Nf3 Nc5 18.Bc2 Be7 19.Rfe1 a5 20.Re2 b5 21.Rae1 Ra6 | shorter or clearer wording | doesnt blunder Bxc5 Bxc5, Rxe6 | This doesn’t blunder Bxc5 Bxc5, Rxe6. |
| … 1 Ra6 22.a3 a4 23.Bb1 Bd6 24.Ba2 g5 25.Bxc5 Bxc5 26.Rxe6 | shorter or clearer wording | !! Brilliant sacrifice (i believe, didnt check). It contains a deep idea that fully justif… | !! Brilliant sacrifice, and it is Stockfish’s first choice too. It contains a deep idea that fully justifies our bishop on a2. |
| … d6 24.Ba2 g5 25.Bxc5 Bxc5 26.Rxe6 Rxe6 27.Bxd5 Re8 28.g4 | shorter or clearer wording | This looks random but has a very deep idea, trust me. The black position is almost complet… | This looks random but has a very deep idea, trust me. Black’s position is almost completely paralyzed; Black’s only useful plan is …f5 and …Kf6 to unp… |
| … 4.Ba2 g5 25.Bxc5 Bxc5 26.Rxe6 Rxe6 27.Bxd5 Re8 28.g4 Bb6 | shorter or clearer wording | black just doesnt have a usefull move. | Black just doesn’t have a useful move. |
| … Re2 b5 21.Rae1 Ra6 22.a3 a4 23.Bb1 Bd6 24.Ba2 Rd8 25.Be3 | shorter or clearer wording | A knight is the best blockader of a pawn, so the plan is to maneuver our knight to block t… | A knight is the best blockader of a pawn, so the plan is to maneuver our knight to block the isolated queen’s pawn. |
| …  b5 21.Rae1 Ra6 22.a3 a4 23.Bb1 Bd6 24.Ba2 Rd8 25.Be3 d4 | shorter or clearer wording | This tries to give up the weakness in exchange for activity and complications, making our … | This tries to give up the weakness in exchange for activity and complications, making our opponent believe they are winning a piece by attacking our b… |
| … e5 7.dxe5 Nxe5 8.Bc2 Bd7 9.Nf3 Nxf3+ 10.Qxf3 Qe7+ 11.Be3 | shorter or clearer wording | block the check and develop a piece. | Block the check and develop a piece. |
| … xe5 Nxe5 8.Bc2 Bd7 9.Nf3 Nxf3+ 10.Qxf3 Qe7+ 11.Be3 O-O-O | shorter or clearer wording | A rare move, but we can continu development while attacking both the d-pawn and the king. | A rare move, but we can continue development while attacking both the d-pawn and the king. |
| … 14.Qxe7+ Kxe7 15.Be3 Rhe8 16.Nd2 Kd6 17.O-O-O Kc6 18.Nf3 | shorter or clearer wording | stop the d-pawn advancement and open up the rook. | Stop the d-pawn advancement and open up the rook. |

## Vienna & 1.e4: Caro-Kann: Lanckriet System: 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.h3 g6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| … h3 g6 7.Bf4 Bf5 8.Nf3 Bxd3 9.Qxd3 e6 10.Nbd2 Bd6 11.Bxd6 | shorter or clearer wording | We have to exchange so we don’t lose time. ​ | We have to exchange so we don’t lose time. |
| … e6 10.Nbd2 Bd6 11.Bxd6 Qxd6 12.O-O O-O 13.Rfe1 Nd7 14.a3 | shorter or clearer wording | We don’t have a clear plan, just improve everything until black commits to something. | We don’t have a clear plan, just improve everything until Black commits to something. |

## Vienna & 1.e4: Caro Kann Exchange: 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 e6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 e6 6.Nf3 | standard sentence replaced by what the move does | This is the Caro Kann Defense Exchange Variation. I met this position 6 times in my own ga… | I had this position 6 times in my own games, and this is what I play. It develops the knight and keeps an eye on d4 and e5. Stockfish says: equal (+0.… |

## Vienna & 1.e4: Caro-Kann: Lanckriet System: 2.d4 d5 3.exd5 cxd5 4.Bd3 (4...Nf6)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| …  c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nf6 5.h3 Nc6 6.c3 e6 7.Nf3 | standard sentence replaced by what the move does | This is the Caro Kann Defense Exchange Variation. I met this position 5 times in my own ga… | I had this position 5 times in my own games, and this is what I play. It develops the knight and keeps an eye on d4 and e5. Stockfish says: you are sl… |
| … c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nf6 5.h3 Nc6 6.c3 e5 7.dxe5 | standard sentence replaced by what the move does | This is the Caro Kann Defense Exchange Variation. I met this position 6 times in my own ga… | I had this position 6 times in my own games, and this is what I play. It takes the pawn on e5. Stockfish says: equal (+0.0). |
| 1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nf6 5.h3 e6 6.Nf3 | standard sentence replaced by what the move does | This is the Caro Kann Defense Exchange Variation. I met this position 9 times in my own ga… | I had this position 9 times in my own games, and this is what I play. It develops the knight and keeps an eye on d4 and e5. Stockfish says: you are sl… |

## Vienna & 1.e4: Other defences: 1.e4

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 Nc6 2.Nc3 Nf6 3.d4 | standard sentence replaced by what the move does | This is the Nimzowitsch Defense. I met this position 9 times in my own games. This is my o… | I had this position 9 times in my own games, and this is what I play. It takes its share of the centre. It also opens the diagonal for the bishop on c… |

## Vienna & 1.e4: Alekhine: 1.e4 Nf6

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 Nf6 | shorter or clearer wording | This is the Alekhine’s Defence, a very rare opening, and your job as White is basically to… | This is Alekhine’s Defence, a very rare opening, and your job as White is basically to bully the knight around with your pawns and then use the extra … |
| …  a5 5.Ra3 e6 6.Rg3 g6 7.h4 h5 8.d4 Be7 9.Bd3 Nc6 10.Rxg6 | honest note: Stockfish knows a stronger move | - | A fun sacrifice, and hard to meet for a human. Stockfish likes 10.Nf3 first better: about +2.5, against about +1 here if Black does not take and plays… |

## Vienna & 1.e4: 1.e4 (1...a6, 1...h5)

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.e4 a6 2.Nc3 | standard sentence replaced by what the move does | This is the Kings Pawn Opening St George Defense. I met this position 10 times in my own g… | I had this position 10 times in my own games, and this is what I play. It develops the knight and keeps an eye on e4 and d5. Stockfish says: equal (+0… |
| 1.e4 h5 2.Nf3 | standard sentence replaced by what the move does | This is the Kings Pawn Opening. I met this position 6 times in my own games. This is my ow… | I had this position 6 times in my own games, and this is what I play. It develops the knight and keeps an eye on d4 and e5. Stockfish says: you are be… |
