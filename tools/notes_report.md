# The notes of the opening courses: what changed (9.129.0, 25 December 2026)

Made by `python3 tools/notes_clean.py content.json --write`. Only texts changed: every move, line, level, chapter and arrow is the same as before. The full old texts stay in `sources/` and in the history of `content.json`.

- 2 moves got another text.
- Characters on those moves: 891 before, 981 now.
- Moves with more than one text: 1 before, 1 now (the app shows the best one, the others fold).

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

## Semi-Slav: Anti-Moscow: 6.Bh4

| Move | Why | Before (start) | Now (start) |
| --- | --- | --- | --- |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bh4 | shorter or clearer wording | WATCH OUT. This looks like a quiet retreat. It is not. White is offering a pawn: after 6..… | WATCH OUT. This looks like a quiet retreat. It is not. White is offering a pawn: after 6...dxc4 7.e4 g5 8.Bg3 b5 we reach one of the sharpest gambits … |
| 1.d4 c6 2.c4 d5 3.Nf3 Nf6 4.Nc3 e6 5.Bg5 h6 6.Bh4 dxc4 | shorter or clearer wording | We take the pawn, and we keep it with ...g5 and ...b5. Sharp, but every move has a reason. | We take the pawn. Declining with 6...Be7 is always available and always sound; this is what you add once you are ready for sharper, more theoretical p… |
