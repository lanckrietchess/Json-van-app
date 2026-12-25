#!/usr/bin/env python3
"""9.129.0 (asked by Kyenzo on 24 Dec 2026: "alle cursussen en commentaar nakijken en verbeteren als kan"): the notes of the opening courses.
   python3 tools/notes_clean.py content.json            shows what would change
   python3 tools/notes_clean.py content.json --write    writes content.json and tools/notes_report.md (every change, for Kyenzo)
No move, line, chapter, level or arrow is touched: only the texts (`n`) of a move. What was wrong (found on 25 Dec 2026):
 1. One position had up to nine texts under each other (the same remark from three versions of a course): 304 of the 1,392 moves with a note had two or more.
 2. Notes of the Black courses stood in the White course and the other way round ("why the doubled pawns are good for us", in the Colle).
 3. Notes for the maker, not for the player: book lists, "the source scan does not allow a reconstruction", "easy to sell to students", lesson numbers that do
    not exist in the app ("see Lesson 07", "Cursus 1").
 4. A few chess mistakes (FIX): a move that is not possible, dark squares called light.
Now every move has its best note first; other notes stay only when they say something else. The original exports stay in sources/.
Test: python3 tests/notes.test.py"""
import json, re, sys
import chess          # pip install chess: only the board, for the facts about a move

# ---------------------------------------------------------------- 1. whole notes, by group (or chapter) and position
CO, CG, SS, CK, BG = 'Colle-Koltanowski', 'Colle Model Games', 'Semi-Slav', 'Caro-Kann', 'Black Model Games'
GAMES_W = """Complete tournament games, every one of them with a position from your own repertoire.

Opening theory tells you what to play. A whole game shows you how: what the pieces want once the book is over, which plans work, and what a real opponent does when things go wrong for him.

Play each game through once without stopping. Then go back to the moves with a note and ask yourself first: what would I have played here, and why?"""
GAMES_B = """Model games for your Black repertoire: strong players in exactly your seat.

A repertoire teaches you the moves. A game teaches you what those moves are for. Watch a grandmaster use the same queenside majority with ...b5 and ...a6, or play against the same isolated pawn, and you know what to do when it is on your own board.

Play each game through once without stopping. Then go back to the moves with a note and ask yourself first: what would I have played here, and why?"""
FULL = [
 (CO, '1.d4', ["""WELCOME TO THE COLLE.

You play almost the same seven moves in every game: d4, Nf3, e3, Bd3, Nbd2, O-O, and c3 when you need it. You set up your pieces the same way, and then you attack.

One move decides most games: e4. Everything before it is preparation. This course shows you when it works, and what to do when it does not.""",
"""OPENINGS DO NOT PRODUCE POSITIONS, THEY PRODUCE STRUCTURES. The Colle produces only five. Learn the plan for each and you will never again reach move 15 without knowing what to do.
1. THE GREEK GIFT - the sacrifice on h7. A recurring pattern you must recognise instantly.
2. THE ROOK LIFT - your rook swings to h4 and joins the attack.
3. THE e5 WEDGE - pawn on e5, knight support, kingside pawn storm.
4. THE ISOLATED PAWN - you play against it, or with it.
5. BISHOP PAIR VERSUS SPACE - the slow games, when Black brings his bishop out early."""]),
 (CO, '1.d4 d5', []), (CG, '1.d4 d5', []),
 (CG, '1.d4', [GAMES_W]), (BG, '1.d4', []), (BG, '1.d4 c6', [GAMES_B]), (BG, '1.e4', []), (BG, '1.e4 c6', [GAMES_B]),
 (CG, '1.Nf3', ["White starts with 1.Nf3 and comes back to the Colle by another move order. Nearly every branch of the opening is in this game, so treat it as a review of what you know."]), (SS, '1.Nf3', []),
 (SS, '1.d4', []),
 ((CO, CG), '1.d4 Nf6', ["Black does not show his hand yet. You do not need to know it: 2.Nf3, 3.e3 and 4.Bd3, the same set-up as always. Most games come back to the positions you know after ...d5 and ...c5."]),
 ((CO, CG), '1.d4 d5 2.Nf3 Nf6 3.e3', ["""This modest pawn move is the whole opening. It opens the diagonal for your light-squared bishop.

IMPORTANT: your dark-squared bishop on c1 is now blocked. That is the price you pay. Do not worry about it: that bishop usually comes out later via b2, or after you push e4. Koltanowski's own reasoning for e3 before e4: by keeping your pawns modest for now, you give Black no advanced target to attack. If Black ever stops e4 completely without weakening his own position, it is Black who gets the better game, so timing this break is the whole art of the opening.""",
"""THE ONE DECISION THAT MATTERS MOST: does e4 work, or not?
- Black plays ...Nc6 and ...c5: take on c5 first, then e4.
- Black plays ...Nbd7: Re1 first, then e4, and take back with the ROOK.
- Black plays ...b6 and ...Bb7, or a very solid ...Be7: e4 is blunted. Switch to Ne5 and f4.

THE STRUCTURES THIS OPENING PRODUCES:
1. ISOLATED QUEEN'S PAWN, after e4 and the exchanges. You attack; do not let the game reach a simple endgame.
2. HANGING PAWNS c4 and d4: more space, but two pawns to defend. Push d4-d5 at the right moment.
3. THE e5 WEDGE, after Ne5 and f4. You attack on the kingside with g4; Black counters on the queenside.
4. BISHOP PAIR VERSUS SPACE, with h3 and g4 when his bishop comes out early. Slow and positional, and your two bishops decide the endgame."""]),
 ((CO, CG), '1.d4 d5 2.Nf3 Nf6 3.e3 e6 4.Bd3 c5 5.c3 Nc6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.e4', ["THE BREAK. Everything you did was preparation for this one move. The centre opens, your bishop on d3 comes alive, and the attack begins."]),
 ('*8...Bxc5', None, ["""THE FORK IN THE ROAD. You have two good moves here.

9.e4 is the classical Koltanowski: direct and attacking. Play it when your opponent is unknown or under roughly 1800, when you want the initiative, and when you are willing to take some risk.

9.b4 is the Phoenix: positional, and the harder nut for a prepared opponent. Play it when he answers 9.e4 Qc7 10.Qe2 with a confident 10...h6, or when you want an unbalanced game with less risk.

Learn 9.e4 completely first. Add 9.b4 when you keep reaching the middlegames after 9.e4 and find them unsatisfying, and not a day before.""",
"""WHAT 9.b4 ACTUALLY IS: a Semi-Slav with colours reversed and a tempo extra. If you know the Semi-Slav, you already understand the plans: expand on the queenside, break with c3-c4, and use the majority. Most opponents will see the position for the first time in their life.

THE CATCH: your extra tempo is Bd3, and that bishop can become a target for ...e5-e4 and ...Ng4-e5. The tempo is not free.

AND THE LIMITS OF 9.e4: against accurate defence it gives White little. Even a 2660-rated grandmaster (Mamedyarov) once drifted into nothing with it against Volokitin at the 2004 Calvia Olympiad. Below 1800 it still scores heavily."""]),
 (CK, '1.e4', ["""WELCOME TO YOUR BLACK REPERTOIRE. The big idea: you answer everything with 1...c6.
- Against 1.e4 you get a Caro-Kann.
- Against 1.d4 you get a Slav or Semi-Slav.
- Against 1.c4 and 1.Nf3 you end up in one of those two.

One move, one system, every game: less to memorise, more to understand.

Does your opponent always open 1.d4? After 1...c6 he can still play 2.e4, and you are in a Caro-Kann. So do not skip this course.""",
"""THE SIX STRUCTURES OF YOUR BLACK REPERTOIRE:
1. The Advance French with the good bishop (Caro-Kann, 3...c5)
2. The Tartakower doubled f-pawns
3. The isolated queen's pawn, seen from the defending side (Panov)
4. The Meran queenside majority
5. The bishop-pair structure (Moscow)
6. The doubled g-pawns after Nxg6 hxg6 (you meet them in four different openings)

THE HABIT: at move fifteen, name the structure before you calculate anything."""]),
 (CK, '1.e4 c6', ["The move that makes the whole repertoire work. We prepare ...d5 while keeping the c8-bishop free - unlike the French, where that bishop gets locked in.",
"""A WORD ON HONESTY: every repertoire has soft spots. A course that pretends otherwise is selling comfort, not chess. Where our lines are only "fine" rather than "better", I say so, because knowing which of your positions are worse is what stops you from pressing too hard and losing them."""]),
 ((CK, BG), '1.e4 c6 2.d4 d5', ["""Now White must decide what to do with the tension:
- 3.e5, the Advance: by far the most common
- 3.Nc3 or 3.Nd2, the Classical
- 3.exd5, the Exchange, and with 4.c4 the Panov
- 3.f3, the Fantasy, and 2.Nc3, the Two Knights
- 2.d3, the King's Indian Attack, a completely different move order

Each of them has its own chapter. Start with the Advance and the Classical: together they are the large majority of your games.""",
"""THE FOUR STRUCTURES OF YOUR CARO-KANN. Most of your games leave theory around move twelve. What decides them is whether you recognise which of these four you are in.

1. THE ADVANCE FRENCH STRUCTURE (pawns e5 against e6 and d5, our bishop OUTSIDE the chain).
Plan: pressure d4 with ...Nc6, ...Qb6, ...Nf5. Trade the light-squared bishops if you can. Break with ...f6 only when your pieces are ready.
Do not: play ...e6 before the bishop is out. That is the whole variation thrown away.

2. THE TARTAKOWER STRUCTURE (doubled f-pawns, open e-file).
Plan: ...Bd6, ...Re8, ...Nd7-f8, ...Be6, ...Qd7 and play against h3 or with ...f5.
Do not: allow mass exchanges into an endgame. Our structure is a middlegame asset and an endgame liability.

3. THE ISOLATED PAWN STRUCTURE (from the Panov).
Plan: survive the middlegame, trade pieces, then attack the pawn. Blockade the square in front of it.
Do not: weaken your king to avoid the initiative. Sit tight - it fades.

4. THE SYMMETRICAL STRUCTURE (from the Exchange).
Plan: create imbalance. ...Ne4, ...b5-b4, or the ...e5 break.
Do not: assume it is a draw. Symmetry is not equality.""",
"""THE TRAPS YOU MUST AVOID:
1. In the Advance, ...e6 before the bishop is out. You reach an Advance French a tempo down, and Lakdawala calls it a clear mistake.
2. In the Advance with 4.dxc5, spending two or three moves on winning the pawn back at once. Develop first. The pawn usually comes back on its own.
3. In the Tartakower, taking back with the g-pawn. 5...gxf6 is a completely different variation with much more risk.
4. In the Panov, ...Nc6 instead of ...Nbd7 at the wrong moment, allowing d4-d5 with tempo.

THE TRAPS YOU CAN SET:
1. The delayed pin. In the Tartakower, play ...Re8 before ...Bg4 and let White commit to h3. Most opponents play it automatically and hand you a target for the rest of the game.
2. The delayed capture. Wait until White commits a piece before you take or release the tension. The same move is often worth much more two moves later.
3. The queen retreat. Provoking a committal pawn move and then stepping back with the queen is a real gain, even though it looks like lost time.

THE HABIT: before every capture and every developing move, ask one question. Does this move commit me to something? If yes, can I wait one move and make my opponent commit first?"""]),
 ((CK, BG), '1.e4 c6 2.d4 d5 3.e5 c5', ["""OUR MOVE, AND THE HEART OF THIS COURSE.

WHY WE PLAY IT: we head for a French pawn structure, but WITHOUT the bad bishop. In the French, Black's light-squared bishop gets buried behind pawns on e6 and d5. Here we strike at d4 first, and our bishop still has g4 and f5 available.

THE PRICE: we used two moves (...c6 and ...c5) to do what the French does in one. We are paying a full tempo for a much better bishop. The line has its own name, the Arkell/Khenkin Variation, after the players who did the most to make it popular.

HONEST WARNING: this line is sharp and it does not forgive sloppiness. You cannot work it out at the board. Learn your answers to 4.c3, 4.dxc5 and 4.Nf3 before you play it."""]),
 ((CK, BG), '1.e4 c6 2.d4 d5 3.e5 c5 4.c3', ["""The most natural move, and the one you will face most often. White props up d4.

GOOD NEWS: this is exactly what we want. 4.c3 gives us a French structure with our bishop already outside the pawn chain, for the modest price of one tempo."""]),
 (SS, '1.d4 c6', ["""THE SAME FIRST MOVE AS AGAINST 1.e4. That is the whole point of this repertoire.

ONE WARNING: White can now play 2.e4, and you are simply in a Caro-Kann. That is not a problem, it is your other course, but it does mean that you need both. Do not tell yourself "my opponent plays 1.d4, so I only need this one".""",
"""THE FIVE RECURRING DECISIONS OF YOUR BLACK REPERTOIRE. Almost every game you play with 1...c6 comes down to one of these.

1. WHERE DOES THE LIGHT-SQUARED BISHOP GO? Out to f5 or g4 BEFORE ...e6. The rule is not "always ...Bf5". It is: only bury the bishop if you are being paid for it. In the Semi-Slav we are: ...dxc4 and ...b5 give it the long diagonal.
2. WHEN DO WE TAKE ON c4? Only when the recapture suits us. Against 6.Qc2 the same capture is bad on move six and excellent on move eight, because by then the bishop must recapture instead of a pawn.
3. WHEN DO WE BREAK WITH ...c5? Only once it is supported: ...a6, ...b4 or a rook on c8 first. An unprepared ...c5 is met by d4-d5 with tempo.
4. DO WE ACCEPT THE PAWN? Advance 4.dxc5: develop first, take later. Catalan 5.g3: take it, but give it back for development when the moment comes. Anti-Moscow 6.Bh4: only if you have studied the gambit properly.
5. MIDDLEGAME OR ENDGAME? Tartakower: keep queens on, our structure is a middlegame asset. Moscow: patience, the bishop pair does not expire. Panov: trade pieces, the isolated pawn gets weaker with every exchange.""",
"""THE TRAPS YOU MUST AVOID:
1. ...dxc4 against 6.Qc2 before White commits the bishop. He recaptures with a pawn after b3 and the entire ...b5 plan disappears.
2. ...Bf5 in the English move order 1.c4 c6 2.Nf3 d5 3.e3 Nf6 4.Nc3 Nbd7, because 5.cxd5 cxd5 6.Qb3 hits b7 and d5 and the bishop must return to c8.
3. ...dxc4 against 5.Bg5 without knowing your ground. That is the Botvinnik, and we avoid it with 5...h6 every single time.
4. ...c5 in the Meran before the rook and the b-pawn are ready. The break needs ...a6 or ...b4 first.

THE TRAPS YOU CAN SET:
1. The delayed capture. Against 6.Qc2, take on c4 only once the bishop must recapture.
2. The ...b4 deflection. In the modern Meran, ...b4 before ...c5 drives the knight to a4 or e2, where it does far less.
3. The Exchange Slav with ...Ne4 and ...f5. Most opponents assume that symmetry means safety and never adjust.

THE BRIDGE TO YOUR WHITE REPERTOIRE: the e5-outpost you build with White in the Colle is the outpost you take away with Black by playing ...Nd7 and ...f5. The Bxh7 sacrifice you hunt for with White is the one you defuse with ...h6 and ...Nf8. Study both colours together: a structure you have seen from both sides is much easier to understand."""]),
 ((SS, BG), '1.d4 c6 2.c4 d5', ["Now we have a Slav. From here we aim for one specific structure: pawns on c6, d5 and e6.",
"""THE FOUR STRUCTURES OF YOUR 1.d4 REPERTOIRE. Most of your games leave theory around move fourteen. What decides them is whether you recognise the structure in front of you.

1. THE MERAN STRUCTURE (pawns a6-b5-c5 against White's centre).
Plan: ...Bb7, ...a6, then ...c5. After d4-d5 and the exchange on e6, use the f-file and think seriously about castling long.
Do not: hurry ...c5 before ...a6 - the break loses its force.

2. THE MOSCOW STRUCTURE (we own the bishop pair, no weaknesses).
Plan: ...g6 and ...Bg7, then ...e5 or ...c5 at the right moment.
Do not: rush. The bishop pair does not expire; improve a piece and wait.

3. THE DOUBLED g-PAWN STRUCTURE (after Nxg6 hxg6).
Plan: use the open h-file, and remember that f5 and h5 are denied to White.
Do not: think of the doubled pawns as a weakness. You accepted them on purpose.

4. THE SYMMETRICAL EXCHANGE STRUCTURE.
Plan: ...Ne4 and ...f5, or a minority attack with ...b5-b4.
Do not: assume a draw.""",
"""AN HONEST AUDIT OF THIS REPERTOIRE.
WHERE WE ARE GENUINELY FINE:
- The Meran with 9.a3 and 11...Rc8. Modern, tested, and balanced.
- The Anti-Meran with 6.Qc2. The queen really does end up misplaced on c2.
- The Catalan set-up with 5.g3. White is the one taking a risk, and even Kramnik as White could not prove anything against careful play.
- The Exchange Slav with 6...Ne4. Not better, but full of play.
WHERE WE ARE EQUAL AND SHOULD BE HAPPY WITH IT:
- The Moscow with 6.Bxf6 Qxf6. We have the bishop pair and no weaknesses. Do not over-press.
WHERE IT GETS COMPLICATED:
- Against 6.Bh4 the gambit 6...dxc4 is not a line you can improvise. No study time for it? 6...Be7 is completely sound and always available.

THE ONE HABIT THAT MATTERS MOST: in every line, ask when to take on c4 and when to break with ...c5. Get those two decisions right and the rest follows."""]),
 ((SS, BG), '1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7', ["Our tabiya. The knight supports ...c5 and ...e5 and keeps everything together. White has two main tries now: 6.Bd3, the Meran, and 6.Qc2, the Anti-Meran."]),
 ((SS, BG), '1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bh4', ["""WATCH OUT. This looks like a quiet retreat. It is not.

White is offering a pawn: after 6...dxc4 7.e4 g5 8.Bg3 b5 we reach one of the sharpest gambits in modern chess, with theory running past move twenty-five. It is objectively fine for Black, but it is not something to play from general understanding.

You have two good answers: 6...Be7, calm and sound, or 6...dxc4 once you have studied it.""",
"""WHAT ACCEPTING LEADS TO: White gets a powerful centre, a real lead in development, and a black kingside that usually rules out short castling. Black gets the pawn itself and genuine, if demanding, counterplay on the queenside. Engines rate Black's chances highly, but only for a player who knows every critical branch. Lakdawala calls it the scariest chapter of his repertoire, and compares the positions to a Picasso painting."""]),
 ((SS, BG), '1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bh4 Be7', ["""WE DECLINE, and simply develop. What we get is a normal Queen's Gambit type of position: solid, familiar, and nothing to memorise.

BE CLEAR WITH YOURSELF ABOUT WHAT THIS COSTS: taking the pawn with 6...dxc4 is the more ambitious choice. Declining costs you nothing in safety, but it gives White the comfortable, low-risk game he was hoping for. That is a fair trade while your study time is better spent elsewhere."""]),
 ((SS, BG), '1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bh4 dxc4', ["We take the pawn. Declining with 6...Be7 is always available and always sound; this is what you add once you are ready for sharper, more theoretical positions."]),
 (SS, '1.c4 c6', ["""THE ENGLISH. Same first move as always, and in practice White almost always transposes into something we already know.
WHERE THE MOVES LEAD:
- 2.d4 d5 gives us a normal Slav or Semi-Slav.
- 2.e4 d5 gives us a Caro-Kann.
- 2.Nf3 d5 3.g3 is the Reti.
- 2.Nc3 d5 3.cxd5 cxd5 is the Exchange Slav.
So the English needs almost nothing new from you. The one genuinely independent system is below."""]),
 ((SS, BG), '1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7 6.Bd3 dxc4 7.Bxc4 b5 8.Bd3 Bb7 9.O-O a6 10.e4 c5 11.d5 Qc7 12.dxe6 fxe6 13.Bc2 Bd6 14.Ng5 Bf8 15.f4 O-O-O 16.Qe1 e5 17.a4 b4 18.Ne2 h6 19.fxe5 Nxe5', ["""Here you have seen the whole plan of the Meran with ...a6: the queenside expansion, the central break, the bishop back to f8, and the kings on opposite sides.

The game went on as a sharp, roughly balanced battle on both wings for another twenty-five moves. Black's central knight and active pieces gradually told, and Dreev won a long ending.

TAKEAWAY: this line gives Black a genuinely fighting, balanced game against 6.Bd3, even when, as here, your own king is not obviously safer than White's. Trust the structure.

M.Sadler-A.Dreev, Groningen 1997."""]),
]
# notes that belong to the other side of the board, by how they begin: 'b' = only in a Black course, 'w' = only in a White course
SIDE = [('b', "THE BISHOP COMES OUT"), ('b', "WE REFUSE TO CO-OPERATE, and bring the bishop out"), ('b', "The critical try, exactly as in the Caro-Kann"), ('b', "Now ...e6 is fine: the bishop is already outside"), ('b', "THE KEY MOVE. Chase the bishop"), ('b', "The hunt. White wants"),
 ('b', "The critical hunt, exactly"), ('b', "The critical try - White hunts"), ('b', "THE KEY MOVE, and by some distance the only real try"), ('b', "THE CRITICAL TRY, exactly as in the Caro-Kann"), ('b', "With this move White guarantees himself the bishop pair"), ('b', "THE STRUCTURE THAT APPEARS IN FOUR DIFFERENT PARTS"),
 ('b', "Doubled pawns, open h-file"), ('b', "ACCEPT THE DOUBLED PAWNS"), ('b', "White has NOT committed the knight to c3"), ('b', "White has not yet played Nc3, which means our knight on b8")]
# White's own words for the positions that keep no note that way
ADD = [(CO, '1.d4 d5 2.Nf3 Nf6 3.e3 Bf5 4.c4 c6 5.Nc3 e6 6.Nh4', "THE KEY MOVE. Chase the bishop and take the bishop pair. Without this, you have nothing."),
 (CO, '1.d4 d5 2.Nf3 Nf6 3.e3 Bf5 4.c4 c6 5.Nc3 e6 6.Nh4 Bg6 7.Nxg6 hxg6', "You have the bishop pair. Be fair about what Black has: the open h-file, and a pawn on g6 that takes f5 and h5 away from your pieces. So do not hurry to castle short: develop, keep the centre, and let the two bishops speak later.")]
DROP_NOTE = ["Let's begin.", "Let's get to work.", "Everything in this course starts here.", "The most common choice.", "White obliges.", "Our tabiya.", "The main line.", "The normal continuation.", "And that is the whole system.",
 "FIRST THE WARNING, because this is where club players and even strong players go wrong.", "Book. 8.dxc5 before 9.e4 - your rule from Cursus 1, applied automatically.", "Playable, but objectively this rare idea does not lead to any advantage - see Lesson 02 for the full cautionary tale of what happens when White drifts with it.",
 "Lessons 04-08: the Phoenix.", "Lessons 04-07: the Phoenix.", "The starting position of the whole system. Lessons 01 to 06 cover every serious Black reply here.", "Lessons 01-03: where 9.e4 runs out of steam, and how to fight back when it does.", "The freeing break arrives on schedule.",
 "This particular source game shows White's quieter try; the sharper main battleground with 4.Nf3 and 4.dxc5 is covered in depth in your Advanced course.", "We stay with the treatment from the earlier courses. Below is the alternative so you can judge for yourself.",
 "Our solid answer from the Speedcourse. At this level you should also understand the alternative.", "The central grab you already know from the Speedcourse. At this level we go two moves deeper on both of White's serious tries.", "Our line, as before. Now the details."]
DROP_START = ["THE MOSCOW DECLINED - this is the exact source game"]
DROP_PARA = re.compile(r"^(SOURCES?\b|A NOTE ON (THE )?SOURCES|A NOTE ON ACCURACY|STILL TO COME|A HONEST SOURCING NOTE|EDITORIAL NOTE: this particular)")
# ---------------------------------------------------------------- 2. sentences: (old, new). "" takes the sentence away
SENT = [
 ("the sheer number of", "the sheer number of"),
 ("Same moves, different books. Do not be confused", "Same moves, different names. Do not be confused"),
 ("That leads to sharper, more forcing lines you do not need yet - see the note in Lesson 09.", "That leads to sharper, more forcing lines you do not need yet."),
 ("A concrete decision, and one worth explaining to your students.", "A concrete decision, so understand why."),
 ("BE HONEST WITH YOUR STUDENTS: we do have", "BE HONEST WITH YOURSELF: we do have"),
 ("The natural move, and the authors say Black should be happy to see it - for the reason in point 1 above.", "The natural move, and we are happy to see it: our f6-pawn takes the best squares away from this knight."),
 ("Back to the main road.", ""), ("IF THE TARTAKOWER IS NOT FOR YOU: Lessons 10 and 11 give a complete alternative, the Bareev Variation. Same repertoire, same first three moves, different fourth move. Pick one and stay with it.", "IS THE TARTAKOWER NOT FOR YOU? There is another road with the same first three moves: 4...Bf5, the classical Caro-Kann. You find it in the model games. Pick one and stay with it."),
 ("The authors prefer to wait: by delaying", "We wait: by delaying"),
 ("The authors point out that there is not much White can do to prevent it.", "There is not much White can do to prevent it."),
 ("THE KEY REGROUPING, and the authors point out there is little White can do to prevent it.", "THE KEY REGROUPING, and there is little White can do to prevent it."),
 ("The authors note this scheme normally causes", "This scheme normally causes"), ("and the authors note this set-up normally causes", "and this set-up normally causes"), ("and the authors note that this scheme normally causes", "and this scheme normally causes"),
 ("ROOK FIRST. In the Speedcourse you learned the move; here is the reason.", "ROOK FIRST, and here is the reason."),
 ("it has a name worth teaching: provoke", "worth remembering: provoke"),
 ("THE PRINCIPLE, and it is the same as in Lesson 05: when kings go to opposite wings", "THE PRINCIPLE: when the kings go to opposite wings"),
 ("In the Speedcourse you met the modest 6.d3 - this is the genuine attempt for an edge, and it is at least as common.", "6.d3 is the modest move here. This is the genuine attempt for an edge, and it is at least as common."),
 ("the same idea as our bishop on d6 in Lesson 05.", "the same idea as our bishop on d6 in the Tartakower."),
 ("WHITE'S MORE TESTING TRY, not covered in the Speedcourse.", "WHITE'S MORE TESTING TRY."),
 ("usually get a worse position - see Lesson 7 for exactly why.", "usually get a worse position."),
 ("Objectively Black's most testing try. Compare this to the simpler 9...dxe4 lines from Cursus 1-2, which hand White an edge more or less by force - see games 2 and 4 later in this section.", "Objectively Black's most testing try. The simpler 9...dxe4 hands White an edge more or less by force."),
 ("STRATEGIC POINT WORTH TEACHING AT THIS LEVEL: the value", "WORTH KNOWING: the value"),
 ("CROSS-REFERENCE: for the other classic simplifying try, 10...Bd6 met by 11.Re1 Ng4 12.h3 Nge5 13.Nxe5! Nxe5 14.exd5 exd5 15.Nf3, see Intermediate Lesson 04 - Koltanowski's own method against the isolated d5-pawn. Nothing changes about that line at this level; it simply needs to be known.", "The other classic simplifying try is 10...Bd6. Then comes 11.Re1 Ng4 12.h3 Nge5 13.Nxe5! Nxe5 14.exd5 exd5 15.Nf3: Koltanowski's own method against the isolated d5-pawn."),
 ("Compare this directly to the sacrifice lessons from Cursus 1-2: taking away one sacrifice", "Taking away one sacrifice"),
 ("the whole Greek Gift idea from Lesson 1 is switched off", "the whole Greek Gift idea is switched off"),
 ("Seizing space and continuing the waiting game - but objectively this rare try does not lead anywhere, since it ignores the much stronger 12.Kh1! from Lesson 01. STUDY THIS GAME AS A WARNING OF WHAT DRIFTING LOOKS LIKE, NOT AS A MODEL TO COPY.", "Seizing space and waiting. Objectively this rare try does not lead anywhere: the much stronger move is 12.Kh1! Study this line as a warning of what drifting looks like, not as a model to copy."),
 ("Compare it to Lesson 1 where you were mating.", "Compare it with the main line, where you were mating."),
 ("later ...Nf4 resource (see Lesson 07).", "later ...Nf4 resource."), ("when choosing between 10.Bb2 and 10.a3 (Lesson 07).", "when choosing between 10.Bb2 and 10.a3."), ("prefer 10.a3 over 10.Bb2 - see Lesson 07.", "prefer 10.a3 over 10.Bb2."),
 ("The move actually played in the source game - and a further inaccuracy.", "The move played in the game, and a further inaccuracy."),
 ("The restrained and correct move - see Lesson 05 for the greedy but mistaken 13...f5.", "The restrained and correct move. The greedy 13...f5 is a mistake."),
 ("SECTION B: Black's knight goes to d7 instead of c6. The point is concrete - after a future d4xc5, the recapture ...Nxc5 would hit your bishop on d3 with tempo, so White's automatic Cursus 1 plan of 8.dxc5 no longer works cleanly. The answer, as you already know from Cursus 2, is to change plans completely: forget dxc5, and play Re1 followed by e3-e4 instead.", "Black's knight goes to d7 instead of c6. The point is concrete: after dxc5 the recapture ...Nxc5 hits your bishop on d3 with tempo, so the plan with 8.dxc5 no longer works cleanly. Change plans completely: forget dxc5, and play Re1 followed by e3-e4."),
 ("The Cursus 2 signature move. The rook supports", "The rook supports"), ("THE MOVE THAT DEFINES SECTION B. Because", "THE MOVE THAT DEFINES THIS SYSTEM. Because"),
 ("Same sacrifice, different move order - proof that the pattern from Lesson 1 keeps appearing across this whole opening.", "Same sacrifice, different move order: this pattern keeps appearing across the whole opening."),
 ("add the support - the same golden rule from Lesson 0 applies here too.", "add the support. The golden rule: play c3 only when d4 is attacked."),
 ("the golden rule from Lesson 7 about never", "the golden rule about never"),
 ("because it teaches patience - the hardest skill to sell to a club player.", "because it teaches patience."),
 ("WHY THIS LESSON IS EASY TO SELL TO STUDENTS: no memorisation, two bishops, no weaknesses. Many will prefer this to the Meran, and that is a perfectly respectable preference.", "WHY THIS IS EASY TO PLAY: no memorisation, two bishops, no weaknesses. You may well prefer this to the Meran, and that is a perfectly respectable preference."),
 ("WHEN TO UPGRADE: if you start meeting", "WHEN TO LEARN MORE: if you start meeting"), ("learn 6...dxc4 properly from the advanced course, working through Dreev's book with a board.", "learn 6...dxc4 properly."),
 ("\n\nCompare this game with your Speedcourse Lesson 01 and Intermediate Lesson 01: this is the exact source game behind that line, played by one of the finest Semi-Slav experts of all time with the black pieces.", ""),
 ("If this feels like too much right now, that is a fair reaction. See the note in Lesson 08 about a quieter alternative to learn first.", "If this feels like too much right now, that is a fair reaction."),
 ("HONEST WARNING FOR THIS LEVEL: the Meran", "HONEST WARNING: the Meran"),
 ("We are back in the structure of Lesson 01 - the two systems merge, exactly as Pavlovic says.", "We are back in the structure of the main line: the two systems merge."),
 ("The principle is the same as in Lesson 01: deflect", "The principle: deflect"),
 ("That is a topic for the Advanced course once you actually face it - for now, simply know that", "For now, simply know that"),
 ("THE WAITING MOVE. Compare this with your Advanced Lesson 03: White", "THE WAITING MOVE. White"),
 ("transposes straight back to the Anti-Meran from Lesson 02.", "This transposes straight back to the Anti-Meran."),
 ("EDITORIAL NOTE ON MOVE ORDER: your repertoire course continues here with 9...b5 immediately, hitting the bishop and gaining a tempo before anything else - the standard Meran-style technique used throughout this whole repertoire. This source game instead shows Dreev's own preferred alternative, 9...a6 first, keeping White guessing a move longer before committing to ...b5. Both reach the same family of positions; this course keeps teaching 9...b5 first for consistency across every branch of your repertoire, but it is worth knowing Dreev himself rates his own move-order as at least as good.", "The standard Meran technique is 9...b5 at once: it hits the bishop and gains a tempo before anything else. Dreev himself prefers 9...a6 first, keeping White guessing a move longer before he commits to ...b5. Both reach the same family of positions."),
 ("Lakdawala's assessment is worth passing on to your students directly: this is", "Lakdawala's assessment: this is"),
 ("THE PSYCHOLOGY, and it is worth teaching explicitly: the Exchange", "THE PSYCHOLOGY: the Exchange"),
 ("We simply pick up the pawn - the e4-pawn is not hanging because of the fork on d4.", "We simply pick up the pawn, and the queen on d4 protects our own pawn on e4 at the same time."),
 ("THE RETREAT, and the hardest thing to teach.", "THE RETREAT, and the hardest move to believe in."), ("Students hate this move. It looks", "It looks"), ("\nTeach this openly. Students hate retreating. Against a system", "\nAgainst a system"),
 ("Taking on b2 is possible but sharp - see the note in Lesson 08.", "Taking on b2 is possible but sharp."),
 ("The reason is concrete, and it is spelled out clearly in the source game: 4", "The reason is concrete: 4"),
 ("This is exactly the kind of \"small but real\" edge Koltanowski himself pointed you toward in Cursus 1 - do not expect", "This is exactly the kind of small but real edge Koltanowski was after. Do not expect"),
 ("This is the same territorial idea behind the 9.b4 Phoenix you will meet later in Section D, just arriving", "This is the same idea as in the 9.b4 Phoenix, just arriving"),
 ("Reversed Stonewall ideas for White (compare Section C) - the", "Reversed Stonewall ideas for White: the"),
 ("illustration of the Cursus 2 rule for facing ...Nbd7 - Re1", "illustration of the rule for facing ...Nbd7: Re1"),
 ("(this exact clash is why the repertoire treats the ...b6/...Be7 set-up completely differently - see Section C)", "(this exact clash is why the set-up with ...b6 and ...Be7 needs a different plan)"),
 ("SECTION C: Black develops solidly with ...Be7 instead of ...Bd6, and has not yet committed his queenside knight to c6. This is exactly the signal from Cursus 2 to abandon the normal c3/e4 plan and switch to the Reversed Stonewall instead.", "Black develops solidly with ...Be7 instead of ...Bd6, and has not yet committed his queenside knight to c6. That is your signal to leave the normal plan with c3 and e4 and switch to the Reversed Stonewall."),
 (", exactly as you learned in Cursus 1.", "."),
 ("SECTION E, a short but important appendix. Your main plan against the Queen's Indian fianchetto is the Reversed Stonewall from Section C - but that plan", "Your main plan against the Queen's Indian fianchetto is the Reversed Stonewall, but that plan"),
 ("These last two games show what happens then: one full-blooded warning, and one clean demonstration of how to actually handle it. This particular game is included deliberately as a loss - even", "This game is included on purpose as a loss: even"),
 ("CASTLING LONG, and the reasoning is worth teaching explicitly.", "CASTLING LONG, and here is the reasoning."), ("Students find this counter-intuitive. Show them the alternative: after", "Does it feel wrong? Look at the alternative: after"),
 ("THE CLASSICAL VARIATION - the exact source structure behind your Caro-Kann Classical/Tartakower courses. Black", "THE CLASSICAL VARIATION. Black"),
 ("The source game's main try, though objectively one of White's less testing options", "Objectively one of White's less testing options"),
 ("TEACHING POINT: this line", "THE POINT: this line"),
 ("Dreev opens his own book with exactly this assessment of the position, and it is worth learning close to word for word:", "Look at what both sides have:"),
 ("Dreev is explicit in his own preface that the resulting positions are among", "Dreev, who played this all his life, says that the resulting positions are among"),
 (" - three separate chapters of Dreev's book are devoted to nothing else.", "."),
 ("THE MODERN SYSTEM, in Dreev's own words - this is how he characterises White's choice at this exact juncture. From here", "THE MODERN SYSTEM. From here"),
 ("Dreev's own book runs to some two hundred pages on this variation alone, packed with only-moves, novelties and improvements from year to year. The correct way to take this line up is to work through his book chapter by chapter with a board and an engine, treat", "There are books of two hundred pages on this variation alone, packed with only-moves and improvements from year to year. The correct way to take this line up is with a board and an engine: treat"),
 ("OUR LONG-TERM STRATEGY, straight from Dreev's own book: prepare", "OUR LONG-TERM STRATEGY: prepare"), ("OUR TASK FROM HERE, in Dreev's own words paraphrased: develop", "OUR TASK FROM HERE: develop"),
 ("THE KEY LITTLE MOVE OF THE WHOLE CHAPTER, and Dreev's own book is explicit about its status: this is the Modern System, the move that overtook", "THE KEY LITTLE MOVE. This is the Modern System, the move that overtook"),
 ("THE KEY MOVE OF THE WHOLE CHAPTER, and it is not our own invention - it is what Dreev calls the modern main line of this entire variation, the move that took over", "THE KEY MOVE OF THE WHOLE CHAPTER. This is the modern main line, the move that took over"),
 ("Lakdawala's own repertoire, written before this modern treatment took over, still recommends the older 9...b4 - a useful reminder that even strong repertoire books date quickly in the Meran, which is exactly why Pavlovic's more current treatment is the backbone of this lesson.", "Older books still recommend 9...b4, a useful reminder of how quickly theory moves in the Meran."),
 ("A GENUINE ALTERNATIVE WORTH KNOWING, and it is not our own invention - it is Lakdawala's own recommended try for White in his book, so you should expect to meet it.", "A GENUINE ALTERNATIVE WORTH KNOWING. Lakdawala recommends it for White, so you should expect to meet it."),
 ("EXCERPT NOTE: the middlegame plans are now fully established - Black's pieces stream toward the light squares (c5, d4, e5) that White's own pawn moves conceded, while White never found a working plan without f4. The source scan does not permit a confident move-by-move reconstruction of the remaining tactical middlegame, so the course stops here rather than risk an inaccurate sequence. The game continued with Black seizing the initiative outright and winning a model attacking game against White's king.", "The plans are clear now: Black's pieces stream toward the dark squares (c5, d4, e5) that White's own pawn moves gave up, while White never found a working plan without f4. From here Black took the initiative and won a model attacking game against White's king."),
 ("(compare Game 01)", ""), ("aiming your remaining pieces at the light squares he is about to weaken with a3/b3.", "aiming your pieces at the squares he weakens with a3 and b3."),
 ("EXCERPT NOTE: the position after 13.Bg5 is a genuine main-line tabiya of the Anti-Meran, dynamically balanced according to both engines and theory, and it is exactly the kind of position your repertoire is built to reach. The remainder of this particular game is too tactically dense to reconstruct with full confidence from the degraded source scan, so the course reports the outcome rather than guess at the moves: the game stayed roughly level into a long middlegame, until White mishandled a promising fortress-drawing attempt around move 24 and Black's pieces proved the more resourceful; Black went on to win.", "A main-line tabiya of the Anti-Meran: balanced, and exactly the kind of position your repertoire is built to reach. The game stayed roughly level into a long middlegame, until White mishandled a promising fortress around move 24 and Black's pieces proved the more resourceful. Black went on to win."),
 ("EXCERPT NOTE: this reaches a normal isolani middlegame, transposing in spirit to structures you already know well from the Panov and Semi-Slav branches of your repertoire - the same plans", "This reaches a normal middlegame with an isolated pawn, like the ones you know from the Panov. The same plans"),
 ("Some students never warm to the Tartakower. They dislike the doubled pawns, or they want a structure with no long-term concession at all. This lesson is for them.", "Some players never warm to the Tartakower: they dislike the doubled pawns, or they want a structure with no long-term concession at all. Are you one of them? Then this is for you."),
 ("the move most students would never find.", "a move most players would never find."), ("many students dislike facing the Panov", "many players dislike facing the Panov"), ("Compare the two cases and teach them side by side:", "Compare the two cases side by side:"),
 ("Now go to Lesson 1.", ""), ("Now go to Lesson 2.", ""), ("see Lesson 05 for the greedy 13...f5.", "the greedy 13...f5 is a mistake."), ("If we understand the development scheme correctly, the books' own verdict is simple: we should expect full equality.", "If you know this development scheme, you can expect full equality."), ("that is the signal to learn 6...dxc4 from the advanced course.", "that is the signal to learn 6...dxc4."), ("WHAT TO TAKE FROM THIS LESSON: in", "WHAT TO TAKE FROM THIS: in"), ("much like this lesson - nothing new", "much like this one: nothing new"), ("and the whole plan of this lesson, is", "and the whole plan, is"),
 ("The identical structural problem as the previous game - Black's knight", "Black's knight"), ("THE CORRECT ANSWER, and the direct fix for White's mistake in the previous game.", "THE CORRECT ANSWER."), ("A move earlier than in Game 01 - White tries", "White tries"),
 # the model games have names in the app, not numbers
 ("(see game 3, Pecot-Tavares)", "(see the game Pecot-Tavares)"), ("The lesson repeats from game 1 - releasing", "The same lesson again: releasing"), (" - see the note to move 9 in game 1.", "."), ("remember the idea from game 16: this is", "this is"),
 (" - notice this same theme recurring in the Colle-Duchamp and Kukov-Enchev games later in this section.", ". You see the same theme in the games Colle-Duchamp and Kukov-Enchev."), ("with game 8 (Goodman-Conde),", "with the game Goodman-Conde,"), ("the same trade-off you saw in game 3 (Pecot-Tavares).", "the same trade-off as in the game Pecot-Tavares."),
 ("SUMMARY: the same message as the previous game, from a slightly different route - erasing", "SUMMARY: erasing"), ("only after the central exchanges (games 6-8), recapture", "only after the central exchanges, recapture"),
 ("The same isolani tabiya as game 1, one move-order later. Notice how often this structure comes up - it is worth being completely at home in it.", "The same position with an isolated pawn, by another move order. Notice how often this structure comes up: it is worth being completely at home in it."),
 ("Now we transpose back to the familiar 9.e4 position from games 1-2, just with the queen already committed to e2 rather than staying home.", "Now we are back in the familiar 9.e4 position, just with the queen already on e2."),
 ("The exact position from the previous game. Worth noting who Black is here:", "Worth noting who Black is here:"), ("rather than the overextending 13...f5?! seen in the previous game - objectively", "rather than the overextending 13...f5?!: objectively"), ("Helping White yet again, as in the previous game.", "Helping White yet again."),
]
# ---------------------------------------------------------------- 3. chess mistakes
FIX = [
 ("The queen sidesteps and keeps an eye on the queenside. Trying to hold the extra pawn with 8.Qxe4?? Nxe4 simply loses a piece.", "Our knight attacked the queen, so she steps aside. Material is even and our position has no weaknesses: ...Be7, castle, and later ...c5."),
 ("9.b3 cxb3 10.axb3 Bb7 11.Bb2 Qe2 Black simply completed development", "9.b3 cxb3 10.axb3 Bb7 11.Bb2 Black simply completed development"),
 # 25 Dec 2026, Stockfish 16 at depth 22: 17.Qg3 gives the win away (17.Qh3 keeps +2), the end position of the line is +0.1
 ("White has won material and the game. You do not need to memorise this far - just remember the pattern: e5, Nb3, Bxh7+, Ng5+, and bring the queen.", "You do not need to memorise this far. Remember the pattern: e5, Nb3, Bxh7+, Ng5+, and bring the queen.\n\nOne honest detail: 17.Qh3 is stronger than 17.Qg3. Here White is two pawns up, but the knight on a8 cannot get out any more, so the game is about even."),
 ("so this position is winning for us in the long run.", "so in the long run this position is better for us."),
 ("The knight cannot be taken (16...Bxf5 17.Bxf5 leaves White with the bishop pair and a huge lead in development, since Black must then also worry about Qxd5) so Black has to let it stand.", "From f5 the knight looks at d6, g7 and h6. Black can take it: 16...Bxf5 17.Bxf5 gives White the two bishops, and the game stays about even."),
 (" Lakdawala's own treatment of 8.Be2 reaches the same verdict from a slightly different move order (...Bb7, ...a6, ...c5 rather than an immediate ...b4), which is a reassuring cross-check: two independent sources agree that the passive bishop retreat simply hands Black a comfortable game.", " The passive bishop retreat simply gives Black a comfortable game."),
]
SENT = [x for x in SENT if x[0] != x[1]]

# ---------------------------------------------------------------- 3b. Kyenzo's own notes of the 1.e4 course: typing mistakes, in his own words (every sentence stays his)
VOICE = [
 ("the symmetry breaks and his position already a bit worse, suddenly", "the symmetry breaks and his position, already a bit worse, suddenly"),
 ("Put preasure on the pinned piece, he will", "Put pressure on the pinned piece: he will"),
 ("Put Pressure the pinned piece. PP on the PP.", "Put Pressure on the Pinned Piece: PP on the PP."),
 ("it’s already almost lost(+1.6)", "it’s already almost lost (+1.6)"),
 ("I don’t want to get into that. just trust me.", "I don’t want to get into that. Just trust me."),
 ("he didnt stop d4 so we play it, all other moves", "He didn’t stop d4, so we play it. All other moves"),
 ("tricky line, dont take.", "Tricky line: don’t take."),
 ("makes sure that Ka5 can be met with Ba2", "makes sure that Na5 can be met with Ba2"),
 ("an in‑between move,forks and various threats", "an in-between move, forks and various threats"),
 ("which is classic middlegame wisdom. Yes it appears in an opening course.", "That is classic middlegame wisdom. Yes, it appears in an opening course."),
 ("even if it is in a other situation", "even if it is in another situation"),
 ("that’s exactly the kind of position you should study in a focused endgame course.\nBy the time you’re watching this, I might even have an endgame course out that drills these king‑and‑pawn techniques so you can convert “plus one pawn and active king” almost", "that’s exactly the kind of position you should study: the Endgame course in this app drills it."),
 # checked: Stockfish 16, depth 20: 26.Rxe6 +4.1, the next best move +1.3
 ("!! Brilliant sacrifice (i believe, didnt check). It contains a deep idea that fully justifies our bishop on a2.", "!! Brilliant sacrifice, and it is Stockfish’s first choice too. It contains a deep idea that fully justifies our bishop on a2."),
 ("accepts our gambit, We can expand", "accepts our gambit. We can expand"),
 ("fantastic compensation.Our plan", "fantastic compensation. Our plan"),
 ("We sack a pawn, get insane", "We sac a pawn, get insane"),
 ("he could even sack a pawn", "he could even sac a pawn"),
 ("the advanced variation is the best", "the Advance Variation is the best"),
 ("play THY Lanckriet System", "play the Lanckriet System"),
 ("Dont blunder your d poin.", "Don’t blunder your d-pawn."),
 ("Dont give away your bishop, nor allow Bf5.", "Don’t give away your bishop, and don’t allow Bf5."),
 ("develop a piece (plan 0)", "Develop a piece (plan 0)."),
 ("since …h5, …Kg5, and …Kg7 can all defend it", "since …h5, …Ng5, and …Kg7 can all defend it"),
 ("Only move that doesnt just lose the pawn.", "The only move that doesn’t just lose the pawn."),
 ("Take with the rook, dont damage your stucture.", "Take with the rook, don’t damage your structure."),
 ("doesnt blunder Bxc5 Bxc5, Rxe6", "This doesn’t blunder Bxc5 Bxc5, Rxe6."),
 ("black just doesnt have a usefull move.", "Black just doesn’t have a useful move."),
 ("Maybe black thinks this wins a piece.", "Maybe Black thinks this wins a piece."),
 ("but we can continu development", "but we can continue development"),
 ("improve everything until black commits", "improve everything until Black commits"),
 ("leave the black king stuck", "leave the Black king stuck"),
 ("The black position is almost", "Black’s position is almost"),
 ("This is the Alekhine’s Defence", "This is Alekhine’s Defence"),
 ("trap our queen with Qxa8 Qc7, ... Nb6.", "trap our queen: Qxa8 Qc7, and then …Nb6."),
]
WHOLE = {"take the center": "Take the center.", "The vienna": "The Vienna.", "woeps!": "Whoops!", "Woeps!": "Whoops!", "Woeps.": "Whoops.", "Plan 1": "Plan 1: keep the d-pawn frozen.", "Plan1": "Plan 1: keep the d-pawn frozen.",
 "Plan 1 and 2": "Plan 1 and plan 2 at once: freeze the d-pawn, and attack it.", "Plan 0": "Plan 0: develop.", "take the whole center if given to you": "Take the whole center when it is given to you."}
def polish(x):
    """what a proofreader does: no invisible characters, one kind of hyphen, no sentence twice, a capital and a full stop"""
    x = x.replace('\u200b', '').replace('\u2011', '-'); x = re.sub(r'\n{3,}', '\n\n', '\n'.join(l.rstrip() for l in x.split('\n'))).strip()
    x = WHOLE.get(x, x)
    if x.startswith('ince '): x = 'S' + x
    P = x.split('\n')
    for k, p in enumerate(P):                       # the same text twice behind itself (a paste that landed twice)
        S = re.split(r'(?<=[.!?…]) ', p)
        for h in range(len(S) // 2, 0, -1):
            if len(' '.join(S[:h])) > 25 and S[h:2 * h] == S[:h]: P[k] = ' '.join(S[:h] + S[2 * h:]); break
        else:
            for h in range(1, len(S)):
                rest = S[h:]
                if len(' '.join(rest)) > 60 and S[:len(rest)] == rest: P[k] = ' '.join(S[:h]); break
    x = '\n'.join(P).strip()
    m = re.match(r'[a-z]+', x)
    if m and not re.match(r'[a-h](?:[1-8]|x[a-h]|-)', x) and not (len(m.group(0)) == 1): x = x[0].upper() + x[1:]
    l = x.split('\n')[-1]
    if ' ' in l and re.search(r'[A-Za-z0-9)#]$', l) and not re.match(r'\s*(?:-|\d+\.)\s', l): x += '.'
    return x

W = lambda s: re.findall(r"[a-z0-9'+#=-]+", s.lower().replace('’', "'"))
def grams(s, k=3): w = W(s); return set(tuple(w[i:i + k]) for i in range(max(1, len(w) - k + 1)))
def cover(a, b): A, B = grams(a), grams(b); return len(A & B) / max(1, len(A))
META = re.compile(r"\b(Lesson \d+|Cursus \d|Speedcourse|Advanced Lesson|earlier courses?|this course (?:recommends|does|teaches)|Section [A-Z]\b|Games? \d\d)", re.I)
def score(x):
    L = len(x); s = 3 if 120 <= L <= 650 else 2 if 60 <= L < 120 or 650 < L <= 950 else 1 if 950 < L <= 1500 else 0
    s -= 1.5 * min(2, len(META.findall(x)))
    if re.search(r"\b(because|so that|otherwise|if (?:he|white|black|you|they)|the idea|the point|why)\b", x, re.I): s += 1
    return s
STOP = set('the a an and or of to in on is it its this that we our you your he his with for from at by as be are not no so but if then than there here now has have will can may more most all one two what when which who how do does only just very also'.split())
def content(s): return set(w for w in re.findall(r'[a-z0-9]+', s.lower()) if w not in STOP)
def tidy(l):
    """the best note first; a note that another one says too is gone"""
    gone = set()
    for i in sorted(range(len(l)), key=lambda i: len(W(l[i]))):
        for j in range(len(l)):
            if j == i or j in gone or len(W(l[j])) < len(W(l[i])) * .97 or cover(l[i], l[j]) < .62: continue
            if abs(len(W(l[i])) - len(W(l[j]))) <= 3 and l[i].count('\n\n') > l[j].count('\n\n'): gone.add(j); continue
            gone.add(i); break
    rest = sorted((i for i in range(len(l)) if i not in gone), key=lambda i: (-score(l[i]), i))
    # two short remarks that say the same in other words: the first is enough
    out = []
    for i in rest:
        if out and len(l[i]) < 60 and len(out[0]) >= 60: continue
        me = content(l[i])       # two thirds of what it says is already in a note above it: the reader learns nothing new
        if out and me and max(len(me & content(o)) / len(me) for o in out) >= .66: continue
        out.append(l[i])
    return out[:3]
# ---------------------------------------------------------------- 4. the short lines from Kyenzo's own games (9.72.0) had one standard sentence; now what the move does, read off the board
GAP = re.compile(r"^(?:This is the .*?\. )?I met this position (\d+) times in my own games\. (This is my own move from those games, and Stockfish keeps it within a third of a pawn of its best move|This is Stockfish's first choice \(depth 16\)): after it, (.*?)\.$", re.S)
NM = {1: 'pawn', 2: 'knight', 3: 'bishop', 4: 'rook', 5: 'queen', 6: 'king'}
VAL = {1: 1, 2: 3, 3: 3, 4: 5, 5: 9, 6: 100}
sq = chess.square_name
def attackers(b, s, c): return [a for a in b.attackers(c, s)]
def loose(b, s, c):
    """is the piece of colour c on s really in danger: attacked, and not guarded, or attacked by something cheaper"""
    p = b.piece_at(s); at = attackers(b, s, not c)
    if not p or not at: return False
    return not attackers(b, s, c) or min(VAL[b.piece_type_at(a)] for a in at if not b.is_pinned(not c, a) or True) < VAL[p.piece_type]
def ray_pin(b, s, me):
    """the slider on s looks through one enemy piece at the king or the queen behind it"""
    out = []; p = b.piece_at(s)
    dirs = {3: (7, 9, -7, -9), 4: (1, -1, 8, -8), 5: (7, 9, -7, -9, 1, -1, 8, -8)}.get(p.piece_type, ())
    for d in dirs:
        first = None; q = s
        while True:
            f = chess.square_file(q); q += d
            if not 0 <= q < 64 or abs(chess.square_file(q) - f) > 1: break
            x = b.piece_at(q)
            if not x: continue
            if first is None:
                if x.color == me: break
                first = q; continue
            if x.color != me and x.piece_type in (6, 5) and b.piece_type_at(first) not in (1, 5, 6): out.append((first, q))
            break
    return out
def facts(b0, mv, back=False):
    """at most two true sentences about a move of the player, most important first. back = the move before took something on this square"""
    me = b0.turn; b1 = b0.copy(); cap = b0.piece_at(mv.to_square) if not b0.is_en_passant(mv) else chess.Piece(1, not me); p = b0.piece_at(mv.from_square); b1.push(mv); F = []
    t = NM[p.piece_type]; to = sq(mv.to_square); them = not me
    if b1.is_checkmate(): return ['It is checkmate.']
    chk = b1.is_check()
    if b0.is_castling(mv):
        F.append('The king is safe now, and the rook joins the game.')
    elif cap:
        same = cap.piece_type == p.piece_type and p.piece_type in (2, 3) and attackers(b1, mv.to_square, not me)
        centre = p.piece_type == 1 and abs(chess.square_file(mv.from_square) - 3.5) > abs(chess.square_file(mv.to_square) - 3.5)
        F.append(('It takes back on ' + to if back else 'It trades the ' + t + 's on ' + to if same else 'It takes the ' + NM[cap.piece_type] + ' on ' + to) + (', toward the centre' if centre and back else '') + (', with check.' if chk else '.'))
    elif chk: F.append('It gives check, so White has to answer first.' if them else 'It gives check, so Black has to answer first.')
    block = b0.is_check() and p.piece_type != 6 and not cap
    if block: F.append('It blocks the check' + (' and offers a trade.' if any(b1.piece_type_at(x) == p.piece_type for x in b0.checkers() if x in b1.attacks(mv.to_square)) else '.'))
    # what it attacks now and did not attack before
    new = []
    for s in chess.SquareSet(b1.attacks(mv.to_square)):
        x = b1.piece_at(s)
        if x and x.color == them and x.piece_type != 6:
            hot = VAL[x.piece_type] > VAL[p.piece_type] or not attackers(b1, s, them)
            if hot: new.append((VAL[x.piece_type], s, bool(attackers(b1, s, them))))
    new.sort(reverse=True)
    safe = not loose(b1, mv.to_square, me)
    if safe and new and not chk and not block:
        v, s, g = new[0]
        if v > 1: F.append(('The pawn kicks the ' if p.piece_type == 1 else 'It attacks the ') + NM[b1.piece_type_at(s)] + ' on ' + sq(s) + ('.' if g or VAL[p.piece_type] < v else ', which has no guard.'))
        elif p.piece_type != 1: F.append('It attacks the pawn on ' + sq(s) + ', which has no guard.')
    for f, k in ray_pin(b1, mv.to_square, me)[:1]:
        if safe: F.append('It pins the ' + NM[b1.piece_type_at(f)] + ' on ' + sq(f) + ' to the ' + NM[b1.piece_type_at(k)] + '.')
    if p.piece_type == 1 and not cap:
        hit = [s for s in chess.SquareSet(b1.attacks(mv.to_square)) if b1.piece_at(s) == chess.Piece(1, them)]
        if hit: F.append('It hits the pawn on ' + sq(hit[0]) + (', which has no guard.' if not attackers(b1, hit[0], them) else ' and asks the centre a question.' if chess.square_file(hit[0]) in (3, 4) else '.'))
        sup = [s for s in chess.SquareSet(b1.attacks(mv.to_square)) if b1.piece_at(s) == chess.Piece(1, me) and attackers(b1, s, them)]
        if sup and not hit: F.append('It supports the pawn on ' + sq(sup[0]) + '.')
        rk = chess.square_rank(mv.to_square); fl = chess.square_file(mv.to_square)
        if rk == (4 if me else 3) and fl in (2, 3, 4) and any(a for a in attackers(b0, mv.from_square, them) if b0.piece_type_at(a) == 1): F.append('It steps past the pawn and takes space.')
        elif fl in (3, 4) and rk in (3, 4) and not hit and chess.square_rank(mv.from_square) in (1, 6): F.append('It takes its share of the centre.')
    # a pawn or piece of ours that was in danger and is not any more
    for s in b0.occupied_co[me] and chess.SquareSet(b0.occupied_co[me]):
        if s == mv.from_square: continue
        if b0.piece_type_at(s) != 6 and loose(b0, s, me) and not loose(b1, s, me) and mv.to_square != s:
            F.append(('It protects the ' if s in b1.attacks(mv.to_square) else 'It takes care of the ') + NM[b0.piece_type_at(s)] + ' on ' + sq(s) + '.'); break
    if loose(b0, mv.from_square, me) and not loose(b1, mv.to_square, me) and p.piece_type != 6 and not cap: F.insert(0, 'The ' + t + ' was attacked, and here it is safe.')
    if p.piece_type == 4 and not cap:
        fl = chess.square_file(mv.to_square); pw = [s for s in chess.SquareSet(b1.pieces(1, me)) | chess.SquareSet(b1.pieces(1, them)) if chess.square_file(s) == fl]
        if not pw: F.append('The rook takes the open ' + 'abcdefgh'[fl] + '-file.')
        elif not any(b1.color_at(s) == me for s in pw): F.append('The rook looks down the half-open ' + 'abcdefgh'[fl] + '-file.')
    if p.piece_type == 3 and not cap:
        k = b1.king(them); h = chess.H7 if me else chess.H2
        if k in ((chess.G8, chess.H8) if me else (chess.G1, chess.H1)) and h in b1.attacks(mv.to_square): F.append('The bishop aims at ' + sq(h) + ', next to the king.')
        chain = (chess.E6 if not me else chess.E3)
        if chess.square_rank(mv.from_square) in (0, 7) and mv.from_square == (chess.C8 if not me else chess.C1) and b1.piece_at(chain) != chess.Piece(1, me) and chess.square_file(mv.to_square) in (5, 6): F.append('The bishop is out before the pawn chain closes behind it.')
    home = chess.square_rank(mv.from_square) == (0 if me else 7)
    if p.piece_type in (2, 3) and home and not cap and len(F) < 1:
        c = [s for s in (chess.D4, chess.E4, chess.D5, chess.E5) if s in b1.attacks(mv.to_square)]
        F.append('It develops the ' + t + (' and keeps an eye on ' + ' and '.join(sq(s) for s in c[:2]) if c else '') + '.')
    if p.piece_type == 1 and not cap and (not F or F == ['It takes its share of the centre.']):
        o = [s for s in ((chess.C8, chess.F8) if not me else (chess.C1, chess.F1)) if b1.piece_at(s) == chess.Piece(3, me) and len(b1.attacks(s)) > len(b0.attacks(s))]
        if o: F.append(('It also opens' if F else 'It opens') + ' the diagonal for the bishop on ' + sq(o[0]) + '.')
        elif not F and to in ('h3', 'a3', 'h6', 'a6', 'g3', 'g6', 'b3', 'b6'): 
            g = [s for s in chess.SquareSet(b1.attacks(mv.to_square)) if not b1.piece_at(s)]
            if g: F.append('It takes ' + ' and '.join(sq(s) for s in g[:2]) + ' away from their pieces.')
    out = []
    for x in F:
        if x not in out: out.append(x)
    return out[:2]
def gap(x, path):
    m = GAP.match(x)
    if not m: return x
    b = chess.Board(); took = None
    for s in path[:-1]: v = b.parse_san(s); took = v.to_square if b.is_capture(v) else None; b.push(v)
    mv = b.parse_san(path[-1]); f = ' '.join(facts(b, mv, took == mv.to_square)); own = m.group(2).startswith('This is my own')
    return 'I had this position ' + m.group(1) + ' times in my own games' + (', and this is what I play.' if own else ". This is Stockfish's first choice.") + (' ' + f if f else '') + '\n\n' + ('Stockfish says: ' if own else 'It says: ') + m.group(3) + '.'
# ---------------------------------------------------------------- 5. moves of the course itself that Stockfish finds clearly weaker (all 13,870 positions checked, these again at depth 21 on
# 25 Dec 2026: more than a pawn worse, and not still winning). The moves stay (they are Kyenzo's to change); the note says it honestly, first. (chapter, position, note, replaces the old notes)
STRONGER = [
 ('e4-french-papa-ticulat-gambit-b3-d5', '46.Qd4+', "Stronger here: 46.Qd2+. It wins by force: 46...Kb1 47.Kb3, and Black cannot stop mate next to his king. After 46.Qd4+ Black can still hold with 46...Ka2.", False),
 ('semislav-moscow-5-bg5-h6-6-bxf6', '14.Rad1 Nc5 15.g3 Qc7', "Stronger here: 15...Nxb3. White attacked our queen, but his own queen on b3 hangs too. After 16.gxf4 Nxd4 we are a piece up.", False),
 ('semislav-moscow-5-bg5-h6-6-bxf6', '15.b4 e4 16.Nd2 Bf5', "Stronger here: 16...Qxa1+. The rook on a1 is free. After 17.Nb1 our queen looks trapped, but ...Nb8, ...Nc6 and ...Nd4 hit White's queen in time, and we keep the extra rook.", False),
 ('semislav-meran-6-bd3-dxc4-7-bxc4-b5', '12.d5 Bxg3 13.dxe6 Qc7', "Careful, the bishop on g3 is attacked. Stronger here: 13...Bc7. After 14.exd7+ Qxd7 15.Qxd7+ Nxd7 the game is even. After 13...Qc7 White has 14.exd7+ and then takes on g3: he is a piece up.", True),
 ('caro-d4-d5-exd5-cxd5', '11.Bxd6 Nxd6 12.Qc2 Bg6', "Stronger here: 12...Bxf3. After 13.gxf3 Qh4 White's king is open and we are clearly better. After 12...Bg6 13.Bxg6 hxg6 the game is about even.", False),
 ('colle-the-nbd7-set-up-5-nbd7', '14.Bf4 Qa5 15.a3', "Stronger here: 15.Be5. It wants to take on f6, the last guard of h7. Stockfish gives White more than +3 there, and about +1 after 15.a3.", False),
 ('e4-vienna-nc3-nc6-bc4-nf6-d3-na5', '7.Bg5 Be7 8.O-O-O', "Careful: here Black has 8...Bg4. The bishop hits your queen and the rook on d1 behind her, and you lose the exchange. Stronger is 8.Nge2 first, and castle later.", False),
 ('e4-sicilian-2-a3-a3-e6-b4-d5', '7.Bb2 Nf6 8.bxc5', "Stronger here: 8.Bxf6 gxf6 9.Nc3, and the d5-pawn is weak. After 8.bxc5 O-O Black takes the pawn back and has the easier game.", False),
 ('semislav-moscow-5-bg5-h6-6-bxf6', '12.Nxc6 Bd7 13.Bxc4 e5', "Stronger here: 13...bxc6. Take the knight back first, and the game is even. After 13...e5 14.dxe5 White keeps the better game.", False),
 ('semislav-meran-6-bd3-dxc4-7-bxc4-b5', '11.Qc2 Rc8 12.Bd2 b4', "Stronger here: 12...c5, the break we are waiting for. After 12...b4 13.axb4 Bxb4 14.Rxa7 White has won a pawn.", False),
 ('colle-main-line-the-e4-break-9-e4', '16.Qf3 Nf6 17.Qg3', "Stronger here: 17.Qh3, with a winning attack (about +2). After 17.Qg3 Black has 17...Nh5, and most of the advantage is gone.", False),
 ('semislav-meran-6-bd3-dxc4-7-bxc4-b5', '18.Bb2 Rc7 19.Rac1 Rdc8', "Stronger here: 19...Bb7. After 19...Rdc8 White has 20.Na4: the knight hits the queen, and after 20...bxa4 21.Bxa6 White is clearly better.", True),
 ('semislav-moscow-5-bg5-h6-6-bxf6', '10.exd4 Nc6 11.Bxc4 Be7', "Stronger here: 11...Nxe5 12.dxe5 Qxe5+, and we have won a pawn. After 11...Be7 the game is about even.", False),
 ('e4-alekhine-e4-nf6', '8.d4 Be7 9.Bd3 Nc6 10.Rxg6', "A fun sacrifice, and hard to meet for a human. Stockfish likes 10.Nf3 first better: about +2.5, against about +1 here if Black does not take and plays 10...d6.", False),
 ('e4-sicilian-2-a3-a3-nc6-b4-cxb4-axb4-nxb4-c3-ncxxxxxx', '9.Nf3 a6 10.O-O Rb8 11.Bd3', "Stronger here: 11.Bxd7+ Bxd7 12.e5, while the Black king is still in the center. After 11.Bd3 g6 Black gets his pieces out and keeps the extra pawn.", False),
 ('semislav-london-2-bf4-qb6', '3.Nc3 d5 4.Nf3 Nf6 5.e3 Bf5', "The simple route: the bishop comes out before ...e6. If you want more: 5...Qxb2 is possible here. After 6.Na4 Qa3 the queen gets home, and we keep the extra pawn (about one pawn better, says Stockfish).", True),
 ('caro-panov-4-c4', '13.Qa4 Nbxd5 14.Qxc4 Nxc3', "Stronger here: 14...Rc8. The rook hits the queen, and we stay clearly better. After 14...Nxc3 15.bxc3 the game is about even.", False),
 ('semislav-exchange-slav-3-cxd5', '7.Nxe4 dxe4 8.Nd2 f5', "Stockfish even prefers to take: 8...Qxd4 9.e3 Qb6, and we are a little better.", 'last'),
 ('semislav-meran-6-bd3-dxc4-7-bxc4-b5', '16.Qe2 Rfd8 17.b3 Ba6', "Stronger here: 17...c5, again the break. After 17...Ba6 18.b4 White is a little better.", False),
 ('caro-advance-3-c5-4-c3', '8.Bxc6+ bxc6 9.Be3 Bxc5', "Stronger here: 9...Bxf3 first. After 10.Qxf3 Bxc5 we are a little better. After 9...Bxc5 10.Bxc5 Qxc5 11.Qd4 White trades queens and is a little better.", False),
 ('e4-sicilian-2-a3-a3-e6-b4-other', '7.Bb5+ Nd7 8.Qe2+ Be7 9.Bb2', "Stronger here: 9.O-O, king first. After 9.Bb2 Black has 9...d4, and the bishop on b2 looks at a pawn.", False),
 ('semislav-london-2-bf4-qb6', '1.d4 c6 2.Bf4 Qb6 3.Qc1 d5', "Look twice: White guarded b2 and forgot d4. 3...Qxd4 wins a pawn, and after 4.Nf3 Qc5 the queen is safe. 3...d5 is the quiet road.", False),
 ('caro-advance-4-dxc5', '15.Rac1 Rac8 16.Ne2 a5', "Stockfish prefers 16...Be8 here, and then ...b6. After 16...a5 White is a little better.", False),
 ('semislav-catalan-set-up-5-g3', '7.O-O Bb7 8.b3 cxb3', "Stronger here: 8...b4. The knight has to go to a4, and ...c3 comes next. After 8...cxb3 9.Qxb3 the game is about even.", False),
 ('e4-vienna-nc3-nf6-f4-d5-fxe5-nxe4-qf3-f5', '12.Nf3 Be6 13.h4 Qd7 14.Rb1', "Stronger here: 14.Be3, so that the bishop cannot come to c5. After 14.Rb1 Bc5 Black is better.", False),
 ('semislav-moscow-5-bg5-h6-6-bxf6', '6.Bxf6 Qxf6 7.e4 dxe4 8.Nxe4 Qf4', "Stockfish prefers 8...Bb4+ here (a little better for us). After 8...Qf4 9.Bd3 White is a little better.", 'last'),
]
def num(p): return ' '.join((str(i // 2 + 1) + '.' if i % 2 == 0 else '') + m for i, m in enumerate(p))

def clean(c):
    """changes the notes of c['trees'] in place; returns the list of changes [(chapter, position, old notes, new notes)]"""
    log = []; used = set(); full = set(); weak = set()
    def one(x):
        y = x
        y = y.replace('\u200b', '')
        for a, b in FIX + SENT + VOICE:
            if a in y: y = y.replace(a, b); used.add(a)
        y = '\n'.join(re.sub(r'  +', ' ', q).rstrip() for q in y.split('\n'))
        keep = []
        for q in re.split(r'(\n+)', y): keep.append(q)
        out = ''; skip = False
        for q in keep:                       # paragraphs for the maker go, with everything of a list under them
            if re.match(r'^\n+$', q): out += '' if skip else q; continue
            if DROP_PARA.match(q): skip = True; continue
            if skip and q.startswith('- '): continue
            if skip: skip = False; out = out.rstrip('\n') + ('\n\n' if out else '')
            out += q
        return polish(out)
    def walk(t, n, p):
        q = p + [n['m']]; pos = num(q); l = n.get('n') or []; new = None
        for k, (g, at, notes) in enumerate(FULL):
            hit = t['group'] in (g if isinstance(g, tuple) else (g,)) and at == pos if at else t['group'] in (CO, CG) and any('THE FORK IN THE ROAD' in x or 'THE DECISION POINT' in x for x in l)
            if hit and (l or pos in ('1.d4', '1.e4')): new = list(notes) if l else None; full.add(k); break
        if new is None and l:
            m = [x for x in l if x.strip() not in DROP_NOTE and not any(x.startswith(s) for s in DROP_START) and not any(x.startswith(s) and t.get('side') != sd for sd, s in SIDE)]
            m = [y for y in (one(gap(x, q)) for x in m) if y]
            new = tidy(m)
        for g, at, x in ADD:
            if t['group'] == g and pos == at and l and not new: new = [x]
        for k, (tid, end, x, how) in enumerate(STRONGER):
            if t['id'] == tid and (pos == end or pos.endswith(' ' + end)):
                old = [y for y in (new if new is not None else l) if y != x and not (how is True)]; weak.add(k)
                new = (old + [x] if how == 'last' else [x] + old)[:3]
        if new is not None and new != l:
            log.append((t['id'], pos, l, new))
            if new: n['n'] = new
            else: n.pop('n', None)
        for y in n.get('c') or []: walk(t, y, q)
    for t in c['trees']:
        for r in t['tree']: walk(t, r, [])
    miss = [a for a, b in FIX + SENT + VOICE if a not in used]
    return log, miss, [FULL[k][1] for k in range(len(FULL)) if k not in full] + [STRONGER[k][0] + ' ' + STRONGER[k][1] for k in range(len(STRONGER)) if k not in weak]

# ---------------------------------------------------------------- the report for Kyenzo: every move whose text changed, before and after
MAKER = re.compile(r'source|scan|OCR|python-chess|easy to sell|sell to students|Students hate|[Ll]esson \d|LESSON \d|Cursus|cross-check', re.I)
def why(old, new, side):
    o = '\n'.join(old); n = '\n'.join(new); W = []
    if any(x == y[2] for x in new for y in STRONGER): W.append('honest note: Stockfish knows a stronger move')
    if any(GAP.match(x) for x in old): W.append('standard sentence replaced by what the move does')
    if any(a in o for a, b in FIX): W.append('chess mistake corrected')
    if any(x.startswith(s) and side != sd for x in old for sd, s in SIDE): W.append('note of the other colour removed')
    if MAKER.search(o) and not MAKER.search(n): W.append('text for the maker removed')
    if len(old) > max(1, len(new)): W.append(str(len(old)) + ' texts became ' + ('one' if len(new) == 1 else str(len(new)) if new else 'none (they stood in the wrong course)'))
    return '; '.join(W) or 'shorter or clearer wording'
def report(c, log):
    T = {t['id']: t for t in c['trees']}; head = lambda l, k: ' '.join((l[0] if l else '-').split())[:k].replace('|', '/') + ('…' if l and len(' '.join(l[0].split())) > k else '')
    L = ['# The notes of the opening courses: what changed (9.129.0, 25 December 2026)', '',
         'Made by `python3 tools/notes_clean.py content.json --write`. Only texts changed: every move, line, level, chapter and arrow is the same as before. The full old texts stay in `sources/` and in the history of `content.json`.', '',
         f'- {len(log)} moves got another text.', f'- Characters on those moves: {sum(len(x) for l in log for x in l[2]):,} before, {sum(len(x) for l in log for x in l[3]):,} now.',
         f'- Moves with more than one text: {sum(1 for l in log if len(l[2]) > 1)} before, {sum(1 for l in log if len(l[3]) > 1)} now (the app shows the best one, the others fold).', '', '## Chess mistakes in the texts that are corrected', '']
    for a, b in FIX: L += ['- was: ' + ' '.join(a.split())[:260], '  now: ' + ' '.join(b.split())[:260]]
    cur = None
    for tid, pos, old, new in log:
        t = T[tid]
        if tid != cur: cur = tid; L += ['', '## ' + t.get('group', '') + ': ' + t.get('title', tid), '', '| Move | Why | Before (start) | Now (start) |', '| --- | --- | --- | --- |']
        L.append('| ' + (pos if len(pos) < 60 else '… ' + pos[-56:]) + ' | ' + why(old, new, t.get('side')) + ' | ' + head(old, 90) + ' | ' + head(new, 150) + ' |')
    return '\n'.join(L) + '\n'

if __name__ == '__main__':
    p = sys.argv[1]; raw = open(p, encoding='utf-8').read(); c = json.loads(raw); log, miss, nofull = clean(c)
    ch = lambda k: sum(len(x) for l in log for x in l[k]); many = lambda k: sum(1 for l in log if len(l[k]) > 1)
    print(len(log), 'moves changed;', 'characters on them', ch(2), '->', ch(3), '; with more than one note', many(2), '->', many(3))
    for a in miss: print('NOT FOUND', a[:120])
    for a in nofull: print('POSITION NOT FOUND', a)
    if '--write' in sys.argv:
        ind = None if raw[1:3] != '\n ' else len(re.match(r'\{\n( +)', raw).group(1))
        with open(p, 'w', encoding='utf-8') as f: f.write(json.dumps(c, ensure_ascii=False, indent=ind, separators=(',', ':') if ind is None else None) + ('\n' if raw.endswith('\n') else ''))
        if log:
            import os
            with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'notes_report.md'), 'w', encoding='utf-8') as f: f.write(report(c, log))
        print('written')
