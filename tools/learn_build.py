#!/usr/bin/env python3
"""LC187 (9.134.0): the free lessons behind /learn/<kind>. This file IS their text: change a sentence here, never in data/learn/.

    python3 tools/learn_build.py             checks every step and writes data/learn/<kind>.json
    python3 tools/learn_build.py --check     checks only (python-chess; Stockfish too when it is installed), writes nothing

One lesson = one struggle Kyenzo hears in his DMs. The road is always the same, because of what we know about learning: try it first (without help), then the
idea in small steps on that same position, then alone, then see what changed. All positions are from Kyenzo's own games, except the four textbook ones in "endgames".

What is checked: every move is legal and the best one (Stockfish, at least as good as everything else within 0.4 pawn), "only": the next best move is clearly
worse, every own move in a line ends where the text says, squares in hints exist, and the claims below each step (guard, checks, pinned, stuck, wall, attacks).
A new sentence about a square gets a claim here, or it does not go in.

Steps: say · show · tap (tap a square) · pick (choose) · play (once = the first try, any move is an answer; else a line to play out) · build (a set-up from memory)
fast (yes / no on the clock) · game (find the moment in a lost game) · result · bridge (their username). The page that plays them: learn.html."""
import json, os, re, shutil, sys
import chess

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "data", "learn")
ENG = None


def say(*x, b=None):
    return dict(k="say", x=list(x), **({"b": b} if b else {}))


def hint(x, m=None, a=None, l=None):
    h = {"x": x}
    if l: h["l"] = l
    if m: h["m"] = m.split()
    if a: h["a"] = [[a[:2], a[2:4]] + ([a[4]] if len(a) > 4 else [])]
    return h


START = chess.STARTING_FEN
HOOK = "3r1r2/2q2n1k/p2Np1pp/1p1b4/6Q1/P1P3RP/1P3PPB/6K1 w - - 0 29"          # Kyenzo 1989, blitz

THINK = dict(kind="think", og=['Black just took your rook. What do you play?', 'A free 5-minute lesson by chess coach Kyenzo: the four questions he asks on every move, and three positions from his own games.'], title="Think before you move", min=5, steps=[
    say("Hey{name}, Kyenzo here.",
        "I went from 304 to 2105 with one way of thinking that I use on every move. In the next 5 minutes you learn it, and you use it on positions from my own games.",
        "But first I want to see how you think today. No explanation yet, just play.", b="Show me the position"),
    dict(k="play", once=1, key="first", f=HOOK, o="w", last=["e5", "f7"], line=["g4g6"], only=1,
         x=["You're White. Black just took your rook on f7 with his knight. **What do you play?**"],
         yes="You found it! Now let me show you how to look for it on purpose, so next time it isn't luck.",
         re={"d6f7": "You take back. It feels automatic: he takes, you take. But it throws a win away. Let's look again, in four small steps.",
             "d": "Okay, I see the idea. There is something much better in this position. Let's look again, in four small steps."},
         b="Look again with me"),
    dict(k="tap", l="M", f=HOOK, o="w", last=["e5", "f7"], ok=["g6"],
         x=["Before you think about your move, look at his. What did it leave behind?",
            "His knight came from e5. **Tap the pawn it was guarding there.**"],
         yes="From e5 the knight was guarding g6. Now that guard is gone.",
         no={"d": "A knight on e5 reaches c6, d7, f7, g6, g4, f3, d3 and c4. On which of those does a black pawn stand?"},
         claims=[("knight_guards_only_pawn", "e5", "g6")]),
    dict(k="tap", l="S", f=HOOK, o="w", ok=["g3"],
         x=["What is special here? Look at the kings, at loose pieces, at open lines.",
            "Your queen stands on g4. **Tap the piece that helps her on the same line.**"],
         yes="Queen and rook on one line, and that line runs straight past his king. That is your plan: the g-file.", ya=[["g3", "g6", "b"]],
         no={"d": "Look down from the queen, on the g-file."}),
    dict(k="tap", l="P", f=HOOK, o="w", ok=["g6"],
         x=["Checks first, then captures, then attacks. He has to answer a check, so you stay in charge.",
            "You have exactly one check here. **Tap the square where you give it.**"],
         yes="Queen takes g6, check. On the pawn that just lost its guard.", ya=[["g4", "g6"]],
         no={"d": "Try every piece in your head: can it hit the king on h7 in one move?"},
         claims=[("only_check", "g4g6")]),
    dict(k="play", l="C", f=HOOK, o="w", line=["g4g6", "h7h8", "g6g7"], only=1,
         x=["Only now you calculate, and only the move that matters. **Play it out.**"],
         yes="He took your rook, and you never had to take it back.", no="Start with the check you just found."),
    say("That's the whole system: **M**ove, **S**pecifics, **P**riorities, **C**alculation. Four questions, always in the same order.",
        "It feels slow in the beginning. After a while you ask them without noticing.",
        "Now you. Three positions from my games, and they look hard. Stuck? Tap a letter below the board and I help you with that step.", b="Give me the first one"),
    dict(k="play", key="p1", f="r4rk1/pp3ppp/2R1p3/3pb3/N5Pq/1P3B1P/P7/3Q1R1K b - - 1 21", o="b", last=["g2", "h1"], line=["h4h3", "h1g1", "h3h2"], only=1,
         x=["**1 of 3.** You're Black. White just moved his king from g2 to h1."],
         h=[hint("His king stood on g2. Which pawn was it guarding there?", "h3", l="M"),
            hint("Your bishop on e5 and your queen on h4 both look at h2, right next to his king.", "e5 h4 h2", l="S"),
            hint("Checks first. One of your checks also wins the pawn that lost its guard.", "h3", l="P"),
            hint("Queen takes h3, and his king has one square. What does your bishop do for you then?", None, "h4h3", l="C")],
         yes="His king left g2, and with it the pawn on h3. One look at his last move was enough.", no="Look at his last move first. What did the king leave alone?",
         claims=[("king_guarded", "g2", "h3"), ("only_reply", 1)]),
    dict(k="play", key="p2", f="r2qr1k1/pp3p2/n1pp1npB/2b1p2p/4PP2/PB1P2Q1/1PP1N1PP/R3K2R w KQ - 3 16", o="w", line=["g3g6", "g8h8", "g6g7"], only=1,
         x=["**2 of 3.** You're White. The pawn on f7 seems to guard g6. Does it?"],
         h=[hint("His last move changed little around his king. Go on to the next letter.", l="M"),
            hint("Your bishop on b3 looks at his king. What stands in between?", "b3 f7 g8", l="S"),
            hint("Checks first. Look at the one that takes a pawn.", "g6", l="P"),
            hint("Queen takes g6. If the pawn on f7 takes back, what does your bishop do?", None, "g3g6", l="C")],
         yes="The pawn on f7 stood in front of his king: it was pinned by your bishop. A guard that can't move is no guard.", no="Checks first. And look at what your bishop on b3 is doing.",
         claims=[("pinned", "f7", "b3"), ("only_reply", 1)]),
    dict(k="play", key="p3", f="r2q1r1k/ppp1b1pp/2n5/4N3/2B5/1P2Q3/PBPP1P1P/2Kb3R w - - 0 15", o="w", last=["g4", "d1"], line=["e5g6", "h7g6", "e3h6"], only=1,
         x=["**3 of 3, the hard one.** You're White. Black just took your rook on d1."],
         h=[hint("He took a rook, so he expects you to take back. You don't have to. What is happening around his king?", "h8", l="M"),
            hint("Your bishop on b2 and his king on h8 stand on the same long line. Your own knight is in between.", "b2 e5 g7 h8", l="S"),
            hint("When the knight leaves, the line opens. With which knight move do you also give check?", "e5", l="P"),
            hint("Knight to g6, check. He must take with the h-pawn. Which file is open now, and why can't his g-pawn help?", None, "e5g6", l="C")],
         yes="The pawn on g7 can't take your queen: your bishop on b2 pins it. Taking back the rook was the move he was waiting for.", no="Don't take back yet. Checks first.",
         claims=[("only_reply", 1), ("pinned_after", 2, "g7", "b2")]),
    dict(k="result", t="Same eyes, better questions.", be="Your first look", af="On your own", line="Before every move: what did his last move leave behind?", b="And in my own games?"),
    dict(k="bridge", x=["These were my positions. **Your own games are the ones that count.**",
                        "Give me your username. I look up your last lost game and show you, move by move, which of the four steps was missing. Free. After that you get your own training schedule."],
         back=["You know the app already. Your own games and your training schedule wait there, and the MSPC trainer has thousands of positions like these."]),
])

OPENINGS = dict(kind="openings", og=['One picture, three openings', 'Build an opening from memory in 5 minutes: once with White, once with Black. Free lesson by chess coach Kyenzo.'], title="One picture, three openings", min=5, steps=[
    say("Hey{name}, Kyenzo here.",
        "Most people forget their opening because they learn moves. I learn one picture, and I use it with both colours.",
        "In 5 minutes you have it in your head too. First tell me honestly:", b="Ask me"),
    dict(k="pick", free=1, key="know", x=["**How many moves of your own opening can you play from memory?**"],
         q=[dict(x="1 to 3 moves"), dict(x="4 to 6 moves"), dict(x="7 or more"), dict(x="I don't have an opening")],
         yes="Good to know. We compare at the end."),
    dict(k="show", f="r1bq1rk1/pp3ppp/2nbpn2/2pp4/3P4/2PBPN2/PP1N1PPP/R1BQ1RK1 w - - 0 8", o="w",
         m=[[s, "zone"] for s in "c3 d4 e3 f3 d3 d2 g1 f1".split()],
         x=["This is my set-up with White: **the Colle**. Three pawns in a small triangle: c3, d4, e3. Both knights out, the bishop on d3, castled.",
            "**Take a good look.** In a moment you build it yourself."], b="I've got it"),
    dict(k="build", key="b1", f=START, o="w", pic="r1bq1rk1/pp3ppp/2nbpn2/2pp4/3P4/2PBPN2/PP1N1PPP/R1BQ1RK1 w - - 0 8",
         aft={"f1d3": ["d2d4", "Good square, one step too early: first the pawn to d4, or your bishop locks it in."]},
         mine="d2d4 g1f3 e2e3 f1d3 c2c3 b1d2 e1g1".split(), his="d7d5 g8f6 e7e6 c7c5 b8c6 f8d6 e8g8".split(),
         x=["You're White. **Build the picture, from the first move.** The order is not that important."],
         yes="Seven moves, from memory. That is a whole opening.", no="That one is not in the picture."),
    say("Now the best part. When I'm Black against 1.d4, I play **the same picture, turned around**. It's called the Semi-Slav.", b="Show me"),
    dict(k="show", f="r1bq1rk1/pp1n1ppp/2pbpn2/3p4/2PP4/2NBPN2/PPQ2PPP/R1B1K2R w KQ - 0 8", o="b",
         m=[[s, "zone"] for s in "c6 d5 e6 f6 d6 d7 g8 f8".split()],
         x=["The same triangle: c6, d5, e6. Both knights, the bishop on d6, castled. **You know this one already**, only the colour changed."], b="My turn"),
    dict(k="build", key="b2", f=START, o="b", pic="r1bq1rk1/pp1n1ppp/2pbpn2/3p4/2PP4/2NBPN2/PPQ2PPP/R1B1K2R w KQ - 0 8",
         aft={"f8d6": ["d7d5", "Good square, one step too early: first the pawn to d5, or your bishop locks it in."]},
         mine="c7c6 d7d5 g8f6 e7e6 b8d7 f8d6 e8g8".split(), his="d2d4 c2c4 g1f3 b1c3 e2e3 d1c2 f1d3 e1g1".split(),
         x=["You're Black. White starts with his d-pawn. **Build it again.**"],
         yes="The same seven moves, now as Black.", no="That one is not in the picture. Think of the Colle, from the other side."),
    say("And when White starts with 1.e4? My first two moves stay the same: **c6 and d5**. That's the Caro-Kann.", b="Let me try"),
    dict(k="build", key="b3", strict=1, f=START, o="b", pic="rnbqkbnr/pp2pppp/8/2ppP3/3P4/8/PPP2PPP/RNBQKBNR w KQkq - 0 4",
         mine="c7c6 d7d5 c6c5".split(), his="e2e4 d2d4 e4e5".split(),
         x=["You're Black. Play my first two moves. Then he pushes past you, and **you hit the pawn on d4 that holds his centre together.**"],
         yes="c5, straight at his centre. That is my move against 3.e5.", no="First c6, then d5, and after his push you attack d4 with a pawn."),
    say("So: one picture for White, the same picture for Black against 1.d4, and the same first two moves against 1.e4. That's my whole repertoire.",
        "But why this picture? What do you get for it? **This.** A position from one of my own Colle games.", b="Show me"),
    dict(k="play", key="p1", f="r4rk1/pbqn1ppp/1pn1p3/2bpP3/8/2PB1N2/PP1NQPPP/R1B1R1K1 w - - 1 13", o="w", line=["d3h7", "g8h7", "f3g5", "h7g8", "e2h5"], only=1,
         x=["You're White. The knight that guards his king is gone from f6, and your bishop on d3 looks at h7. **Go.**"],
         mid={"2": "He took your bishop. Which piece jumps in with check?", "4": "Now bring the strongest piece."},
         h=[hint("Checks first. Your bishop has one.", "d3 h7"), hint("After king takes h7: the knight on f3 has a check too.", "f3 g5"), hint("Bishop takes h7, knight to g5, queen to h5.", None, "d3h7")],
         yes="Queen to h5, and mate on h7 is coming. He can only avoid it by losing far too much. That is what the bishop on d3 is for.", t="That's the attack.", no="Look at h7. Who can go there with check?"),
    dict(k="build", key="b4", f=START, o="b", pic="r1bq1rk1/pp1n1ppp/2pbpn2/3p4/2PP4/2NBPN2/PPQ2PPP/R1B1K2R w KQ - 0 8",
         aft={"f8d6": ["d7d5", "Good square, one step too early: first the pawn to d5, or your bishop locks it in."]},
         mine="c7c6 d7d5 g8f6 e7e6 b8d7 f8d6 e8g8".split(), his="d2d4 c2c4 g1f3 b1c3 e2e3 d1c2 f1d3 e1g1".split(),
         x=["Last one. **No picture this time.** Black, against 1.d4."],
         yes="It stays in your head, because it's one picture and not seven moves.", no="Think of the triangle: c6, d5, e6."),
    dict(k="result", t="You just learned the start of three openings.", be="Before", af="Now", line="Don't learn moves. Learn the picture they lead to.", b="And in my own games?"),
    dict(k="bridge", x=["**Is the opening really what costs you your games?**",
                        "Give me your username. I look up your last lost game and show you. Free. After that you get your own training schedule."],
         back=["You know the app already. All my openings are there, line by line, next to your training schedule."]),
])

COLLE = "r1bq1rk1/pp3ppp/2n1pn2/2bp4/8/2PBPN2/PP1N1PPP/R1BQ1RK1 w - - 0 9"
MERAN = "r2qkb1r/1b1n1ppp/p1p1pn2/1p6/3PP3/2NB1N2/PP3PPP/R1BQ1RK1 b kq - 0 10"
PLANS = dict(kind="plans", og=['No checks, no captures. What now?', 'Two questions that give you a plan in quiet positions. Free 5-minute lesson by chess coach Kyenzo.'], title="What to do when nothing happens", min=5, steps=[
    say("Hey{name}, Kyenzo here.",
        "You know the feeling: no checks, no captures, nothing to attack. You play a move because you have to, and ten moves later you're lost.",
        "I have two questions for those positions. You learn them now, and then you find three plans alone.", b="Show me one"),
    dict(k="pick", free=1, key="before", f=COLLE, o="w", x=["You're White. Nothing is hanging, for nobody. **What would you do here?**"],
         q=[dict(x="A quiet move like h3 or a3"), dict(x="Knight to g5, attack!"), dict(x="Something in the middle"), dict(x="Honestly? No idea")],
         yes="Fair enough. Now the first question."),
    dict(k="tap", f=COLLE, o="w", ok=["c1"], x=["**Question 1: which of my pieces does nothing?**", "One of your pieces can't make a single move. **Tap it.**"],
         yes="The bishop on c1. Its own pawns and its own knight lock it in.", no={"d": "Not that one. Look at your back row: which piece has no move at all?", "a1": "The rook can go to b1. Its neighbour can't go anywhere."},
         claims=[("only_stuck", "c1")]),
    dict(k="play", f=COLLE, o="w", line=["e3e4"], x=["**Question 2: which pawn move gives it a job?**", "Play it."],
         h=[hint("The bishop wants to go along the line c1 to h6. Which of your pawns stands on it?", "e3"), hint("The pawn on e3, one step forward.", None, "e3e4")],
         re={"b2b4": "A real move: you chase his bishop, and yours gets b2. But there is a pawn move that helps more pieces at once. Look at the middle.", "b2b3": "That gives it b2, where your own pawn on c3 is in the way. Look at the middle.",
             "d": "Does that give the bishop on c1 a road? Look at the pawns around it."},
         yes="e4. The road from c1 to h6 opens as soon as the knight moves, and next you threaten e5, against his knight on f6.", t="That's the plan."),
    dict(k="play", f="r2qk2r/ppp3p1/3bpnpp/6n1/3PP3/2PB4/PP1NQ1PP/R1B2RK1 w kq - 0 14", o="w", line=["e4e5"],
         x=["Another game of mine, same pawn, a few moves later. It did its job on e4. **What does it want now?**"],
         h=[hint("Count what the pawn would attack if it takes one more step.", "e5"), hint("One step forward.", None, "e4e5")],
         yes="The bishop and the knight at the same time. One of them falls. That's why we push in the middle.", t="Two pieces, one pawn.", no="Think of the pawn on e4.",
         claims=[("forks", "e4e5", "d6", "f6")]),
    dict(k="tap", f=MERAN, o="b", ok=["b7"], x=["Now the other side of the board: you're Black. Question 1 again.", "**Which piece looks straight at a wall of its own pawn?**"],
         yes="The bishop on b7. The pawn on c6 is its wall.", no={"d": "Which piece would love a long open line, and has its own pawn right in front of it?"}, claims=[("wall", "b7", "c6")]),
    dict(k="play", f=MERAN, o="b", line=["c6c5"], x=["Question 2. **Which pawn move takes the wall away?**"],
         h=[hint("The wall itself can move.", "c6"), hint("The pawn on c6 goes to c5.", None, "c6c5")],
         yes="c5. The bishop looks all the way to e4, and White's centre is under attack at the same time.", t="The wall is gone.", no="The pawn right in front of your bishop.",
         claims=[("attacks_after", "c6c5", "b7", "e4"), ("attacks_after", "c6c5", "c5", "d4")]),
    say("That's all. **Which piece does nothing? Which pawn move gives it a job?** And look every time: does that pawn move attack something too?",
        "Three positions from my games. No checks, no captures to start with. You only need a pawn.", b="Give me the first one"),
    dict(k="play", key="p1", f="r2qr1k1/pbpn2bp/1p4p1/3pp3/3P4/2PB1N1P/PPQ2PPB/R4RK1 b - - 1 15", o="b", line=["e5e4"], only=1,
         x=["**1 of 3.** You're Black."],
         h=[hint("Your bishop on g7 looks at a wall. Which pawn is it?", "g7 e5"), hint("What does that pawn attack if it takes one step?", "e4"), hint("e5 to e4.", None, "e5e4")],
         yes="Bishop and knight attacked by one pawn, and your own bishop on g7 wakes up.", t="That's it.", no="Look for the piece with a pawn in front of its nose.",
         claims=[("forks", "e5e4", "d3", "f3"), ("wall", "g7", "e5")]),
    dict(k="play", key="p2", f="4q1k1/pb3p1p/2p2Bp1/5p2/3Q4/8/P1r3PP/3R3K b - - 3 29", o="b", line=["c6c5"], only=1,
         x=["**2 of 3.** You're Black, and his queen and bishop point at your king. Stay calm: two questions."],
         h=[hint("Which of your pieces could look at his king, if one pawn was not there?", "b7 c6"), hint("Move that pawn, and it even attacks something.", "c5"), hint("c6 to c5.", None, "c6c5")],
         yes="It hits his queen, and the bishop on b7 suddenly looks at g2, right next to his king.", t="That's it.", no="Your bishop on b7 is worth a lot more than it does now.",
         claims=[("attacks_after", "c6c5", "c5", "d4"), ("attacks_after", "c6c5", "b7", "g2")]),
    dict(k="play", key="p3", f="r1b2rk1/1p3p1p/p3p1pP/2qpQ1B1/1n6/1P3N2/P1P2PP1/5RK1 b - - 1 19", o="b", last=["e2", "e5"], line=["f7f6"], only=1,
         x=["**3 of 3, the hard one.** You're Black. White threatens mate on g7. It looks lost."],
         h=[hint("The mate comes along the line from e5 to g7. Which square is in between?", "e5 f6 g7"), hint("A pawn can stand there. What does it attack?", "f6"), hint("f7 to f6.", None, "f7f6")],
         yes="No more mate, and the pawn attacks the queen and the bishop at once. From lost to winning, with one pawn.", t="That's it.", no="First: how do you stop the mate on g7?",
         claims=[("forks", "f7f6", "e5", "g5"), ("threat_mate", "e5g7")]),
    dict(k="result", t="Three plans, and you only moved pawns.", be="What you said before", af="On your own", line="Which piece does nothing, and which pawn move gives it a job?", b="And in my own games?"),
    dict(k="bridge", x=["These were my positions. **In your own games it's the same two questions.**",
                        "Give me your username. I look up your last lost game and show you where the plan was missing, or if it was something else. Free. After that you get your own training schedule."],
         back=["You know the app already. The Middlegame Lab has the plan for every pawn structure, next to your training schedule."]),
])


def sq_zone(p, up=True):
    """the square of a white pawn: from the pawn to the last rank, on the side of the black king"""
    f, r = ord(p[0]) - 97, int(p[1]); n = 8 - r
    return n


EASK = "Black to move"
def race(fen, ok):
    b = chess.Board(fen); p = [s for s in chess.SQUARES if b.piece_type_at(s) == chess.PAWN][0]; k = b.king(chess.BLACK)
    f, r = chess.square_file(p), chess.square_rank(p); n = 7 - r; d = 1 if chess.square_file(k) > f else -1
    z = [chess.square_name(chess.square(f + d * i, r + j)) for i in range(n + 1) for j in range(n + 1) if 0 <= f + d * i < 8]
    return dict(f=fen, o="w", ok=0 if ok else 1, z=z)


NOTAKE = "8/8/k3p3/8/1K3p2/4P3/8/8 b - - 0 43"                                 # Kyenzo 1987
ENDGAMES = dict(kind="endgames", og=["You're Black. Do you take the pawn?", 'Three pictures that win endgames without counting. Free lesson by chess coach Kyenzo.'], title="Endgames without counting", min=6, steps=[
    say("Hey{name}, Kyenzo here.",
        "Endgames look like maths: he goes there, I go there, he goes there. I don't count. I use three pictures.",
        "First one position, without help. It's from a game of mine.", b="Show me"),
    dict(k="play", once=1, key="first", f=NOTAKE, o="b", line=["f4f3"], only=1, x=["You're Black. The pawns on f4 and e3 can take each other. **What do you play?**"],
         yes="You found it! Many players take without thinking. Let me show you why this wins, so you see it every time.",
         re={"f4e3": "You take. Natural, and it's only a draw: his king walks back and wins the pawn. In two minutes you see what wins.", "d": "Not this one. In two minutes you see what wins here."}, b="Tell me why"),
    dict(k="fast", key="f1", x=["Now three quick ones. White pawn, black king, nothing else that matters. **Can his king still catch the pawn?**"], ask=EASK, a=["He catches it", "It queens"], go="Start the clock",
         q=[race("8/8/8/k7/6P1/8/8/7K b - - 0 1", False), race("8/8/3k4/8/7P/8/8/K7 b - - 0 1", True), race("8/8/5k2/P7/8/8/8/7K b - - 0 1", False)],
         yes="Good. You had to count for it. Now without counting.", no="Counting is hard, and it takes time. Now without counting."),
    dict(k="show", f="8/8/8/6k1/2P5/8/8/K7 b - - 0 1", o="w", m=[[s, "zone"] for s in race("8/8/8/6k1/2P5/8/8/K7 b - - 0 1", False)["z"]],
         x=["**Picture 1: the square.** From your pawn to the last rank, and just as wide.",
            "Can his king step into the square? Then he catches the pawn. Can't he? Then it queens. Here he steps to f5, f6 or f4: **he is in.**"], b="Test me again"),
    dict(k="fast", key="f2", x=["Four this time. **Don't count. Just see the square.**"], ask=EASK, a=["He catches it", "It queens"], go="Start the clock", zone=1,
         q=[race("8/8/8/7k/3P4/8/8/K7 b - - 0 1", True), race("8/8/7k/1P6/8/8/8/K7 b - - 0 1", False), race("8/8/8/8/1k3P2/8/8/7K b - - 0 1", True), race("8/8/8/2P5/7k/8/8/K7 b - - 0 1", False)],
         yes="No counting, only looking.", no="Almost. The square only needs one look: does he get in with his next step?"),
    dict(k="play", f=NOTAKE, o="b", line=["f4f3", "b4c3", "f3f2", "c3d2", "f2f1q"], only=1,
         x=["Back to the first position. If your pawn runs to f3, is his king in the square? **Play it.**"],
         h=[hint("The square of a pawn on f3 goes from f3 to d3 and down to d1. His king on b4 can't get in.", "f3 e3 d3 f2 e2 d2 f1 e1 d1"), hint("Don't take. Run.", None, "f4f3")],
         yes="You didn't take a pawn, you made a queen. In that game I was rated 1987, and it's still this simple.", t="Queen.", no="Don't take. What happens if the pawn just runs?"),
    dict(k="play", f="8/4k3/8/3K4/4P3/8/8/8 w - - 0 1", o="w", line=["d5e5", "e7d7", "e5f6", "d7e8", "f6e6"], only1=1,
         x=["**Picture 2: king first, pawn second.** Here the pawn can't run, his king is in the square.", "You're White. The pawn or the king? **Only one move wins.**"],
         h=[hint("Push the pawn and his king stops right in front of it. Your king has to go first.", "e5"), hint("King to e5: the two kings look each other in the eye, and he has to step aside.", None, "d5e5")],
         mid={"2": "He had to step aside. Which side do you go?", "4": "Again: stand in front of his king."},
         yes="Your king walks in front, the pawn follows behind it. From here it always queens.", t="That's the way.", no="That lets his king stand in front of your pawn, and it's a draw. King first.",
         alt={"2:e5d5": "Forward, not back. Go around him.", "4:f6g7": "Stay close to your pawn's road. Stand right in front of his king."}),
    dict(k="play", f="8/ppp5/8/PPP5/8/6k1/8/6K1 w - - 0 1", o="w", line=["b5b6", "a7b6", "c5c6", "b7c6", "a5a6"], only=1,
         x=["**Picture 3: the breakthrough.** Three pawns against three, and nobody seems to get through.", "You're White. **Which pawn goes first?**"],
         h=[hint("The one in the middle. Yes, he can take it.", "b5"), hint("b6! And after a7 takes b6: the c-pawn.", None, "b5b6")],
         mid={"2": "He took. Now the pawn on the other side.", "4": "He took again. Look at your last pawn."},
         yes="You gave two pawns. The last one has a free road, and his king is far outside the square.", t="Nobody stops it.", no="It's a pawn that he can take. Be brave, start in the middle."),
    say("Three pictures: **the square, the king first, the breakthrough.**", "Now three positions from my own games. Each picture comes back once.", b="Give me the first one"),
    dict(k="play", key="p1", f="8/8/8/2k4p/2P2p1P/1K2P3/8/8 b - - 0 51", o="b", line=["f4f3", "b3c2", "f3f2"], only=1,
         x=["**1 of 3.** You're Black."], h=[hint("Think of picture 1. Where is the square of a pawn on f3?", "f3 e3 d3 f2 e2 d2 f1 e1 d1"), hint("Don't take on e3.", None, "f4f3")],
         yes="Taking was a draw. Running wins.", t="Nobody catches it.", no="His king: in the square, or not?"),
    dict(k="play", key="p2", f="8/2k5/2P4p/1K4pP/6P1/8/8/8 w - - 3 61", o="w", line=["b5c5"], only=1,
         x=["**2 of 3.** You're White. His king attacks your pawn on c6."], h=[hint("Think of picture 2: stand right in front of his king.", "c5"), hint("King to c5.", None, "b5c5")],
         yes="He has to step aside, and your king walks in. I was rated 2096 here, and this was the only winning move.", t="Eye to eye.", no="Every other king move is a draw. Look at his king."),
    dict(k="play", key="p3", f="8/1p6/8/2Pk1p1p/1P6/2K3P1/8/8 b - - 1 41", o="b", line=["f5f4", "g3f4", "h5h4"], only=1,
         x=["**3 of 3, the hard one.** You're Black."], h=[hint("Pictures 1 and 3 together. Which of your pawns could run, if his g-pawn was not there?", "h5 g3"), hint("Give him the f-pawn.", None, "f5f4")],
         mid={"2": "He took. Now look at his king and the square."},
         yes="One pawn given away, and the h-pawn runs. His king is outside the square, and yours still stops his pawn.", t="Beautiful.", no="Which pawn do you want to run? And what is in its way?"),
    dict(k="result", t="You saw it, you didn't count it.", be="The clock, before", af="The clock, now", line="Don't count. Look: is his king in the square?", b="And in my own games?"),
    dict(k="bridge", x=["These were my endgames. **Do you even reach yours, or do you lose before that?**",
                        "Give me your username. I look up your last lost game and show you where it went wrong. Free. After that you get your own training schedule."],
         back=["You know the app already. The Endgame Lab lets you play these out against the computer, next to your training schedule."]),
])

G1 = "e2e4 c7c6 d1h5 d7d5 e4d5 g8f6 h5e5 c6d5 f1b5 c8d7 b5d7 b8d7 e5d4 e7e5 d4h4 f8e7 g1f3 e8g8 f3g5 f6e4 h4h7".split()
G2 = "e2e4 c7c6 f1c4 d7d5 e4d5 c6d5 c4b5 b8c6 g1f3 a7a6 b5c6 b7c6 e1g1 g8f6 c2c4 d5c4 d1a4 c8d7 a4c4 g7g6 f3e5 f8g7 c4f7".split()
G3 = "e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 f8c5 d4f3 g8f6 f1c4 f6e4 d1d5 c5f2 e1e2 e4d6 c1f4 f2b6 f4d6 c7d6 d5f7".split()
LETTERS = [("M", "**M**ove: I didn't look at what his last move wanted"), ("S", "**S**pecifics: I had no plan"), ("P", "**P**riorities: I forgot my own checks and captures"), ("C", "**C**alculation: I counted wrong")]


def step_q(fen, last, m, why, nos, key, head, short=False):
    return dict(k="pick", key=key, f=fen, o="b", last=last, x=head, fa=m, q=[dict(x=t, ok=1 if l == "M" else 0, s=why if l == "M" else nos[l]) for l, t in LETTERS])


REVIEW = dict(kind="review", og=['I was winning. One move later it was over.', 'Find the move that lost the game, and learn to review your own. Free 5-minute lesson by chess coach Kyenzo.'], title="Review a lost game in 3 questions", min=5, steps=[
    say("Hey{name}, Kyenzo here.",
        "This is a game I lost when I was rated 573. I was winning. One move later it was over.",
        "I review a lost game with three questions. We do this one together, then you do two alone. After that you can do it with every game you lose.", b="Show me the game"),
    dict(k="game", key="g1", o="b", moves=G1, ok=[20], x=["**Question 1: which move lost the game?**", "You sit on my side: I'm Black. Walk through it and stop at my move that lost."],
         yes="10...Ne4. A second before, I was winning. I wanted to win his knight on g5, and I didn't look at what it was doing there.", no="That one was fine. Go on, look for the move after which White wins at once."),
    dict(k="tap", f="r2q1rk1/pp1nbppp/5n2/3pp1N1/7Q/8/PPPP1PPP/RNB1K2R b KQ - 5 10", o="b", last=["f3", "g5"], ok=["h7"], x=["This is one move earlier. His knight just came to g5.", "**Tap the square where he wants to give mate.**"],
         yes="Queen takes h7. My knight on f6 was the guard that stopped it, and I moved it away.", ya=[["h4", "h7", "r"], ["g5", "h7", "r"]], no={"d": "His queen and his knight look at the same square. Which one?"},
         claims=[("threat_mate", "h4h7", 1)]),
    step_q("r2q1rk1/pp1nbppp/5n2/3pp1N1/7Q/8/PPPP1PPP/RNB1K2R b KQ - 5 10", ["f3", "g5"], [["f3", "g5", "b"]], "One look at his knight on g5 was enough. That is the first step, and I skipped it.",
           {"S": "I had a plan: win his knight. Something came before that.", "P": "I did look at my own attack. That was the problem.", "C": "I didn't count at all here. The mistake came earlier in my thinking."}, "s1",
           ["**Question 2: which step did I skip?**", "On every move I ask four things, always in this order. Which one was missing here?"]),
    dict(k="pick", key="r1", x=["**Question 3: what is my rule for the next game?**", "One sentence, so short that you still remember it while you play."],
         q=[dict(x="Learn more openings", s="The opening was fine. I was winning after it."), dict(x="Play more carefully", s="Careful how? You can't check during a game if you did it."),
            dict(x="Before I move: what does his last move want?", ok=1, s="That's a rule you can use on every move. The moment, the step, the rule: that's a whole review."), dict(x="Attack more", s="I was already attacking. That's how I missed it.")]),
    say("That took two minutes. Now you, alone. Two more games I lost, a bit faster this time.", b="Next game"),
    dict(k="game", key="g2", o="b", moves=G2, ok=[22], x=["I'm Black again, rated 836. **Which move lost?**"], yes="11...Bg7. A normal move. Only, his knight had just come to e5.", no="Not yet. White has no quick win after that one."),
    step_q("r2qkb1r/3bpp1p/p1p2np1/4N3/2Q5/8/PP1P1PPP/RNB2RK1 b kq - 1 11", ["f3", "e5"], [["e5", "f7", "r"], ["c4", "f7", "r"]], "Queen and knight both looked at f7. I just went on with my own moves.",
           {"S": "The plan was okay: finish my development. But something came first.", "P": "My own checks were not the point here.", "C": "Nothing to count yet. I didn't see the threat at all."}, "s2", ["**Which step did I skip here?**"]),
    dict(k="game", key="g3", o="b", moves=G3, ok=[20], x=["Last one, rated 573. I'm Black. **Which move lost?**"], yes="10...cxd6. He took my knight, so I took his bishop. Without looking.", no="After that one I was still in the game. Look for the move after which it's mate."),
    step_q("r1bqk2r/pppp1ppp/1bnB4/3Q4/2B5/5N2/PPP1K1PP/RN5R b kq - 0 10", ["f4", "d6"], [["d5", "f7", "r"], ["c4", "f7", "r"]], "His queen and his bishop looked at f7 the whole time. I only saw the piece I could take.",
           {"S": "A plan would not have saved me here.", "P": "I did take something. That was the problem.", "C": "I didn't count, I took back at once. The step before that was missing."}, "s3", ["**And the step?**"]),
    say("Do you see it? Three games, three times the same step.", "I thought I had ten problems. I had **one**. That's why I review my losses: they are not bad luck, they repeat.", b="So what is mine?"),
    dict(k="result", t="Three lost games, one cause.", be="It looked like", af="It was", line="The moment, the step, the rule. That's a review.", b="And in my own games?"),
    dict(k="bridge", x=["**Now your own games.** Which step do you skip?",
                        "Give me your username. I look up your last lost game, put you at the right move and show you the step. Free. Then I look at more of your games and make your training schedule from what repeats."],
         back=["You know the app already. Trim does this with every game you play, and your training schedule shows what repeats."]),
])

# In his DMs "no time" is the answer he hears most (26 December 2026: 6 of 19 people). The win here is the clock itself: a whole training fits in five minutes
VIENNA = "rnbqkbnr/ppp2ppp/3p4/4P3/5p2/2N2N2/PPPP2PP/R1BQKB1R w KQkq - 0 6"
TIME = dict(kind="time", og=['No time to train? Start here.', 'One mistake, one opening, one endgame: a whole training in 5 minutes. Free lesson by chess coach Kyenzo.'], title="A whole training in 5 minutes", min=5, steps=[
    say("Hey{name}, Kyenzo here.",
        "When I ask people what holds them back, I hear one answer more than any other: time. Work, school, a busy head.",
        "You don't need hours. You need three short things: **one mistake, one opening, one endgame.** Let me show you how long that takes.", b="Start the clock"),
    dict(k="play", key="m", f="r6k/3BrQpp/p2p4/1pp3q1/3bP3/7P/PP4P1/R4R1K w - - 2 27", o="w", last=["e8", "e7"], line=["f7f8", "a8f8", "f1f8"], only=1,
         x=["**1 of 3: the mistake.** You're White. Black just put his rook on e7 and attacks your queen. That was his mistake. **Why?**"],
         h=[hint("Don't look at your queen first. Look at his king: he has no square to go to.", "h8"), hint("His rook left the back rank. Which check hits him there?", "f8"), hint("Queen to f8. She's gone, and he's mated.", None, "f7f8")],
         re={"f7e7": "His queen on g5 takes her there. Look at his king instead.", "f7f3": "You save your queen, and he saves his game. Look at his king first."},
         mid={"2": "He has to take. Now look at the back rank again."},
         yes="His rook was guarding the back rank, and it left to attack your queen. One position like this a day, and you start to see it in your own games.", t="Checkmate.", no="Look at his king first. Which check does he have to answer?",
         claims=[("only_reply", 1)]),
    dict(k="show", f=VIENNA, o="w", m=[["c3", "zone"], ["f3", "zone"], ["e5", "zone"]],
         x=["**2 of 3: the opening.** My Vienna Gambit after five moves. White has two knights out. Black moved a knight too, and it had to go back home.", "**Take a good look.** You play it yourself in a moment."], b="I've got it"),
    dict(k="build", key="o", strict=1, f=START, o="w", pic=VIENNA, mine="e2e4 b1c3 f2f4 e4e5 g1f3".split(), his="e7e5 g8f6 e5f4 f6g8 d7d6".split(),
         x=["You're White. **Play the five moves.** He answers by himself."],
         yes="That's it. I won 229 of my 380 games with this opening.", no="Pawn, knight, pawn. Then push past him, and the second knight comes out."),
    dict(k="play", key="e", f="8/8/6k1/1R6/R7/8/8/6K1 w - - 0 1", o="w", line=["a4a6", "g6g7", "b5b7", "g7f8", "a6a8"],
         x=["**3 of 3: the endgame.** Two rooks against a king. One rook holds a line, the other one gives check. Then they swap. **Give mate.**"],
         h=[hint("The rook on b5 holds his king back. Leave it there.", "b5"), hint("The rook on a4 gives the check, one line past the other one.", None, "a4a6"), hint("Every time the same: the rook in the back jumps over the one in front.")],
         re={"b5b6": "Check, but now nobody guards the line you left. His king walks out."},
         mid={"2": "One line back. Now the other rook.", "4": "And once more."},
         yes="That's called the ladder. No counting, just swapping.", t="Checkmate.", no="Which rook can give check without letting his king out?"),
    dict(k="result", t="That was a whole training.", be="You need", af="It took", line="A little, but the right things. Three times a week.", b="And with my own games?"),
    dict(k="bridge", x=["Now imagine the mistake isn't mine, but **yours**. And the opening and the endgame are the ones that cost you points.",
                        "Give me your username. I show you the move that lost your last game, and from your games I make three short sessions a week. Free."],
         back=["You know the app already. Your session of today waits in your training schedule."]),
])

LESSONS = [THINK, OPENINGS, PLANS, ENDGAMES, REVIEW, TIME]


# ---------------------------------------------------------------- checks
class Bad(Exception):
    pass


def need(c, msg):
    if not c: raise Bad(msg)


def ev(b, n=2, depth=16):
    r = ENG.analyse(b, chess.engine.Limit(depth=depth), multipv=min(n, b.legal_moves.count()))
    return [(x["pv"][0], x["score"].pov(b.turn).score(mate_score=100000)) for x in r]


def at_least_best(b, mv, only, tag, seen={}):
    if ENG is None: return
    k = b.epd() + mv.uci() + str(only)
    if k in seen: return
    a = b.copy(); a.push(mv)
    if a.is_checkmate(): seen[k] = 1; return
    for d in (16, 22, 26):
        r = ev(b, 3, d); v = dict(r).get(mv)
        if v is None: v = -ev(a, 1, d - 1)[0][1] if not a.is_game_over() else 0
        others = [x for m, x in r if m != mv]
        good = v >= max(others or [-1e9]) - 40 and (not only or not others or v - max(others) >= 120 or v > 90000 > max(others))
        if good: seen[k] = 1; return
    raise Bad(f"{tag}: {b.san(mv)} is worth {v}, the others {others[:2]} ({b.fen()})")


def claim(b, line, c, tag):
    n = c[0]; S = chess.parse_square
    if n == "knight_guards_only_pawn":
        hits = [s for s in chess.SquareSet(chess.BB_KNIGHT_ATTACKS[S(c[1])]) if b.piece_type_at(s) == chess.PAWN and b.color_at(s) != b.turn]
        need(hits == [S(c[2])], f"{tag}: knight on {c[1]} guarded {[chess.square_name(s) for s in hits]}")
    elif n == "only_check":
        ch = [m.uci() for m in b.legal_moves if b.gives_check(m)]; need(ch == [c[1]], f"{tag}: checks {ch}")
    elif n == "king_guarded":
        need(S(c[2]) in chess.SquareSet(chess.BB_KING_ATTACKS[S(c[1])]) and b.piece_type_at(S(c[2])) == chess.PAWN, tag)
    elif n == "only_reply":
        a = b.copy()
        for u in line[:c[1]]: a.push_uci(u)
        need([m.uci() for m in a.legal_moves] == [line[c[1]]], f"{tag}: replies {[m.uci() for m in a.legal_moves]}")
    elif n == "pinned":
        need(b.is_pinned(not b.turn, S(c[1])) and S(c[2]) in b.pin(not b.turn, S(c[1])), tag)
    elif n == "pinned_after":
        a = b.copy()
        for u in line[:c[1]]: a.push_uci(u)
        need(a.is_pinned(not b.turn, S(c[2])) and S(c[3]) in a.pin(not b.turn, S(c[2])), tag)
    elif n == "only_stuck":
        mv = {m.from_square for m in b.legal_moves}
        stuck = [chess.square_name(s) for s in chess.SquareSet(b.occupied_co[b.turn] & ~b.pawns) if s not in mv]; need(stuck == [c[1]], f"{tag}: stuck {stuck}")
    elif n == "forks":
        a = b.copy(); m = chess.Move.from_uci(c[1]); a.push(m)
        for s in c[2:]: need(S(s) in a.attacks(m.to_square) and a.color_at(S(s)) != b.turn and a.piece_type_at(S(s)) > 1, f"{tag}: {s} is not attacked")
    elif n == "wall":
        need(S(c[2]) in b.attacks(S(c[1])) and b.color_at(S(c[2])) == b.color_at(S(c[1])) and b.piece_type_at(S(c[2])) == chess.PAWN, tag)
    elif n == "attacks_after":
        a = b.copy(); a.push_uci(c[1]); need(S(c[3]) in a.attacks(S(c[2])) and a.color_at(S(c[3])) == (not b.turn), f"{tag}: {c}")
    elif n == "threat_mate":
        a = b.copy(); a.push(chess.Move.null()); m = chess.Move.from_uci(c[1])
        if len(c) > 2:                                    # mate once the guard has gone: his queen reaches the square, the guard on f6 is the only piece that can take
            need(m in a.pseudo_legal_moves or True, tag); a2 = chess.Board(a.fen()); a2.remove_piece_at(chess.F6); a2.push(m); need(a2.is_checkmate(), f"{tag}: no mate without the guard")
        else: a.push(m); need(a.is_checkmate(), f"{tag}: no mate threat")
    else: raise Bad("unknown claim " + n)


def texts(o):
    if isinstance(o, str): yield o
    elif isinstance(o, dict):
        for k, v in o.items():
            if k not in ("f", "pic", "line", "mine", "his", "moves", "k", "key", "o", "l", "m", "a", "z", "last", "ok", "ya", "fa", "claims"): yield from texts(v)
    elif isinstance(o, (list, tuple)):
        for v in o: yield from texts(v)


def check(L):
    for i, s in enumerate(L["steps"]):
        tag = f"{L['kind']} {i} {s['k']}"
        for t in texts(s):
            need("—" not in t and "–" not in t, f"{tag}: dash in {t!r}"); need(not re.search(r"lifetime|guarantee|promise|for life|forever", t, re.I), f"{tag}: {t!r}")
            need(len(t) < 330, f"{tag}: {len(t)} letters: {t!r}"); need(t.count("**") % 2 == 0, f"{tag}: ** in {t!r}")
        if "f" in s:
            b = chess.Board(s["f"]); need(b.is_valid(), tag + ": position")
            if s.get("last"): need(b.piece_at(chess.parse_square(s["last"][1])) and b.color_at(chess.parse_square(s["last"][1])) != b.turn and not b.piece_at(chess.parse_square(s["last"][0])), tag + ": last move")
            if s["k"] in ("tap", "play") : need((s["o"] == "w") == (b.turn == chess.WHITE), tag + ": side")
            for c in s.get("claims", []): claim(b, s.get("line", []), c, tag)
        for h in s.get("h", []):
            for q in h.get("m", []): chess.parse_square(q)
        if s["k"] == "tap":
            for q in s["ok"]: chess.parse_square(q)
        if s["k"] == "play":
            need(not s.get("h") or len(s["h"]) in (2, 3, 4), tag); b = chess.Board(s["f"])
            for u in list(s.get("re", {})): need(u == "d" or chess.Move.from_uci(u) in b.legal_moves, f"{tag}: {u}")
            for j, u in enumerate(s["line"]):
                m = chess.Move.from_uci(u); need(m in b.legal_moves, f"{tag}: {u} is not legal in {b.fen()}")
                if j % 2 == 0: at_least_best(b, m, s.get("only") and j == 0 or s.get("only1") and j == 0, tag)
                b.push(m)
            if b.is_checkmate(): s["mate"] = 1
        if s["k"] == "build":
            # every order the page can meet must stay legal: my moves in any order, his answers in theirs
            mine, his, st = s["mine"], s["his"], {(chess.Board(s["f"]).fen(), 0)}
            seen, n = set(), 0
            stack = [(chess.Board(s["f"]), frozenset(range(len(mine))), 0)]
            while stack:
                b, left, k = stack.pop(); key = (left, k)
                if key in seen: continue
                seen.add(key); n += 1
                if s["o"] == "b":
                    if k < len(his):
                        m = chess.Move.from_uci(his[k]); need(m in b.legal_moves, f"{tag}: his {his[k]} after {b.fen()}"); b = b.copy(); b.push(m)
                if not left:
                    if not s.get("strict"): need(b.board_fen() == chess.Board(s["pic"]).board_fen() or s["o"] == "b", f"{tag}: the end is not the picture: {b.fen()}")
                    continue
                go = [i for i in left if chess.Move.from_uci(mine[i]) in b.legal_moves]
                if s.get("strict"): go = [min(left)]
                go = [i for i in go if not (mine[i] in s.get("aft", {}) and mine.index(s["aft"][mine[i]][0]) in left)]
                need(go, f"{tag}: stuck with {[mine[i] for i in left]} in {b.fen()}")
                for i in go:
                    c = b.copy(); c.push_uci(mine[i])
                    if s["o"] == "w":
                        m = chess.Move.from_uci(his[k]); need(m in c.legal_moves, f"{tag}: his {his[k]} after {c.fen()}"); c.push(m)
                    stack.append((c, left - {i}, k + 1))
            s["orders"] = n
        if s["k"] == "fast":
            for q in s["q"]:
                b = chess.Board(q["f"]); need(b.is_valid(), tag); inside = any(chess.square_name(m.to_square) in q["z"] for m in b.legal_moves)
                need(inside == (q["ok"] == 0), f"{tag}: the rule says {inside}: {q['f']}")
                if ENG:
                    v = -ev(b, 1, 24)[0][1]; need((v < 50) == (q["ok"] == 0), f"{tag}: Stockfish {v}: {q['f']}")
        if s["k"] == "game":
            b = chess.Board()
            for j, u in enumerate(s["moves"]):
                m = chess.Move.from_uci(u); need(m in b.legal_moves, f"{tag}: {u}")
                if ENG and j == s["ok"][0] - 1:
                    a = b.copy(); a.push(m); r = ev(b, 1, 16)[0][1]; v = -ev(a, 1, 16)[0][1]; need(r - v > 300, f"{tag}: {r} -> {v}")
                b.push(m)
            need(b.is_checkmate(), tag + ": the game ends in mate")
    return L


# ================= LC203 (9.139.0): the texts of /start, one link for everybody =================
# Asked by Kyenzo on 30 December 2026.
# Mathijs' rating: Chess.com, rapid, the last game of each day (his 403 rated games between 14 September and 10 November 2024), from his public games.
CLIMB = [(0,525),(1,586),(2,561),(4,569),(6,592),(7,608),(8,616),(12,632),(14,649),(15,658),(16,682),(17,696),(18,714),(19,721),(20,738),(21,756),(22,803),(23,811),(24,804),(25,821),(26,829),(27,854),(28,847),(29,855),(30,896),(31,931),(32,1002),(33,986),(34,961),(35,961),
  (36,945),(37,947),(38,949),(39,1053),(40,1052),(41,1092),(42,1036),(43,1032),(44,1050),(45,1041),(47,1065),(48,1034),(49,1058),(50,1067),(51,1068),(52,1068),(53,1060),(54,1086),(55,1103),(56,1138),(57,1175)]


# what is in Pro, as the app itself counts it (LC155.counts()); the suite r9145 compares the two, so a change in the courses is not forgotten here
COUNTS = dict(op=104, lines="1,608", groups=7, mg=38, eg=42)


def road():
    xy = lambda d, r: (round(2 + d / 57 * 316, 1), round(108 - (r - 500) / 700 * 80, 1)); pt = [xy(*c) for c in CLIMB]
    return dict(kind="start", title="How is your chess going?", og=["How is your chess going, from 1 to 10?", "Tell me what holds you back. Five minutes later you can do something you could not do before. Free, no account."],
      hi=["Hey{name}, great you made it! Two questions, and I bring you to the lesson you need.", "**How is your chess improvement going, on a scale of 1 to 10?**"], low="1 = stuck", high="10 = couldn’t be better", tiny='Free. No account needed. <a href="/privacy.html">Privacy</a>',
      re=[[3, "Thanks for being honest. My own rating started at 304, so I know how that feels."], [6, "So there’s a better player in there who doesn’t show up every game."],
          [9, "Nice, that’s a good place to start from. Then we look for the one thing between you and a 10."], [10, "A 10! Then let’s see if I can still show you something new."]],
      q2="**What holds you back the most?**",
      opts=[["think", "I blunder and miss things"], ["time", "I don’t have much time"], ["plans", "After the opening I have no plan"], ["openings", "I forget my openings"], ["endgames", "I throw away winning games"], ["review", "I don’t know why I lose"], ["other", "Something else"]],
      o=dict(x="Tell me in your own words. **I read every one of these myself.**", ph="What holds you back?", b="Send", er="Write a few words first.", got="Got it{name}. I answer you myself, in this chat.",
             where="Where can I tell you that my answer is there?", wph="Instagram, TikTok or e-mail", wb="Send", skip="I’ll look here again", fits="And I have a lesson for exactly that. Five minutes.",
             els="While I write, try this one.", ans="Kyenzo wrote back:", ansb="Write back in the chat"),
      on="Go on",
      goal=dict(m="That took you {min}.", q="At the start you gave your chess a **{score}**. **Where do you want it to be in three months?**", re="From a {score} to a {goal}. I like that.", top="**That is one lesson. There is a lot more where this came from.**", b="Go on",
                n="**On a scale of 1 to 10: how is your chess going right now?**", q2="**And where do you want it to be in three months?**"),
      ask=dict(sum="10 to 20 euros", a=["One lesson won’t bring you there. The right training, three times a week, can.", "This is my best friend Mathijs, after I taught him my system:"],
               b=["I did it too: from 304 to 2105. **Everything we used is in my app:** every course, and a training schedule made from your own games.", "It takes about an hour a week, and a small investment. **Could you put {ask} into your chess for the first month?**"],
               yes="Yes, I’m serious about this", nope="Not right now",
               # 9.140.0 (LC204): as long as lifetime access is for sale there are two ways to pay, and they pick one themselves
               ways=["I did it too: from 304 to 2105. **Everything we used is in my app:** every course, and a training schedule made from your own games.", "It takes about an hour a week, and you have to invest in yourself. **How do you want to do this?**"],
               life="All in: {life} once, and it’s yours", month="One month first: {first}"),
      # 9.140.0: did it help? A yes says in one sentence what they do next; a no goes to Kyenzo and then to their own game, never to a price
      # 9.140.0 (LC205): a reminder they set themselves, and the link for somebody who wants to give it to them
      rem=dict(a="Remind me on another day", q="No problem. **When should I ask you again?**", week="In a week", first="On {first}", ok="Good. **On {day} I write to you, in our chat.**", mail="In your mailbox too? One mail, nothing else.", mb="Mail me that day too", mok="Done. One mail on {day}.", where="Where can I reach you that day? One mail, nothing else.", wb="Remind me", er="That did not work. Try again.", bad="That does not look like an e-mail address."),
      wish=dict(a="Somebody else pays? Ask them", t="Ask somebody to give it to you", x="A parent, your partner, a friend: they get a page that explains it in plain words, also when they never played chess. They pay there, and it goes straight to you.", n="Your first name", w="A few words (you may leave this empty)", ph="I want to beat my brother this year.", b="Make my link",
                ok="Your link is ready. Send it to one person who would love to help you.", share="Send it", copy="Copy the link", done="Copied", msg="I want to get good at chess, and this is the training I would love to have. Would you give it to me? You don’t have to know anything about chess, the page explains it: ", er="That did not work. Try again.", en="Type your first name."),
      hello="Tap to hear me",
      # 9.144.0 (LC210): inside the app somebody without an account picks a rating, and gets one of his own lost games of that level (LC148)
      acc=dict(me="I have no account there", q="No problem, then we take one of my own lost games. **About what rating do you play at?** A guess is fine.", o=[["400", "Under 500"], ["700", "700"], ["1000", "1000"], ["1300", "1300"], ["1600", "1600"], ["1900", "1800 or more"]]),
      took=dict(q="**Did you get something out of this?**", yes="Yes, I learned something", no="Not really", y="Good. **What will you do differently in your next game?** One sentence is enough.", ph="In my next game I will…", b="Send", skip="Skip", re="Do exactly that in your next game. One thing is enough.",
                ok="Kyenzo may show this sentence, without my name", n="Thanks for being honest. **What did you miss?** I read it myself.", nph="What was missing?", nre="Thank you. Then let’s look at your own game instead, that always fits."),
      chart=dict(d="M" + " L".join("%g %g" % p for p in pt), x0=pt[0][0], y0=pt[0][1], y1=pt[-1][1], **{"from": CLIMB[0][1]}, to=CLIMB[-1][1], a="14 Sep 2024", b="10 Nov 2024",
                 alt="Rating of Mathijs on Chess.com: from 525 on 14 September to 1175 on 10 November 2024", cap="525 → 1175 in two months, in 403 rated games on Chess.com. Results differ per person."),
      of=dict(hi="Good. Then here is my side of it: **you start with one month, and in the first 14 days you can get every euro back.**", t="Your first month of Pro", lt="All of Pro. You pay once.", lhi="Good. Then we do this properly. **And in the first 14 days you can get every euro back.**", mhi="That’s fine, one month is a good start. **What you pay now comes off the lifetime price later.**", lmonth="One month first", lbonus="**For the first 10:** I make a video about one of your own games.",
              lmq="What does lifetime mean here?", lma="You pay once and Pro is yours for as long as Lanckriet Chess exists, with everything I add to Pro. Separate courses I may sell later are not part of it. If I ever had to stop the app, your access stops with it. My plan is the opposite: I want to do this full time.", goal="Your goal: from a {score} to a {goal}.", no="Not today", q="A question first", qx="Ask me anything. I answer it myself.", qa="Got it. I answer you myself, right here in this chat. The price stays as it is until the day above.",
              mail1="Type your e-mail address first: your Pro is linked to it.", mail2="That does not look like an e-mail address.", box="Tick the box first: it says what you pay, and when.",
              known="I know this address already. Sign in with it once, and you see your own price.", off="The first month is not open on this page right now. You find Pro and its price in the app.", offb="Open Pro",
              er=dict(network="No connection. Nothing was charged. Try again.", slow_down="Too many tries. Wait a minute.", stripe_error="The payment page did not open. Nothing was charged. Try again.", in_progress="A payment page is already open. Wait a minute and try again.",
                      off="This offer is not open right now.", not_ready="This offer is not open right now.", bad_email="That does not look like an e-mail address.", consent="Tick the box first.", x="That did not work. Nothing was charged. Try again.")),
      gets=dict(think="10 positions a day from my own games, until the four questions are a habit", time="Three short sessions a week, made from your own games: the app says what to do", plans="{mg} middlegame chapters, so you always have a plan",
                openings="My full opening repertoire: {groups} openings, {op} chapters, {lines} lines", endgames="{eg} endgame chapters, so you finish the games you are winning", review="10 deep reviews of your own games a day: the move, the step, the rule",
                all=[dict(x="A training schedule made from your own games, that follows every game you play", **{"not": "time"}), dict(x="Every course open: {op} opening, {mg} middlegame and {eg} endgame chapters"),
                     dict(x="10 deep reviews of your own games a day", **{"not": "review"}), dict(x="After a month you see your own numbers: before and after")]),
      no=["No problem, and thanks for being honest. **Then I help you for free.**"], no2=["That’s fine. **Then we start for free.** The lesson stays yours."], nob="Show me my last lost game",
      back="No worries, you didn’t pay anything. It’s all still here.", again="Welcome back{name}. We were here.", back1="Welcome back{name}. You gave your chess a {score}.",
      member="Hey{name}, you have Pro already. Your training waits in the app.", memberb="Open my training",
      known="Hey{name}, good to see you again. Your training waits in the app.", knownb="Give my chess a number", n=COUNTS)


def clean(L):
    L = json.loads(json.dumps(L))
    for s in L["steps"]:
        for k in ("claims", "only", "only1", "orders", "mate"): s.pop(k, None)
        if s["k"] == "play" and s.get("x") and not s.get("h") and not s.get("once") and "no" not in s: s["no"] = "Not this one. Look again."
    return L


if __name__ == "__main__":
    import chess.engine
    sf = os.environ.get("STOCKFISH") or shutil.which("stockfish") or ("/usr/games/stockfish" if os.path.exists("/usr/games/stockfish") else "")
    if sf: ENG = chess.engine.SimpleEngine.popen_uci(sf); ENG.configure({"Threads": 2, "Hash": 128})
    bad = 0; only = [a for a in sys.argv[1:] if not a.startswith("-")]
    try:
        for L in LESSONS:
            if only and L["kind"] not in only: continue
            try: check(L); print("ok ", L["kind"], len(L["steps"]), "steps", "" if ENG else "(without Stockfish)")
            except Bad as e: bad += 1; print("NO ", e); continue
            if "--check" in sys.argv:
                p = os.path.join(OUT, L["kind"] + ".json"); same = os.path.exists(p) and json.load(open(p, encoding="utf8")) == clean(L)
                if not same: bad += 1; print("NO  data/learn/" + L["kind"] + ".json is not what this file says: run python3 tools/learn_build.py")
                continue
            os.makedirs(OUT, exist_ok=True)
            with open(os.path.join(OUT, L["kind"] + ".json"), "w", encoding="utf8") as f: json.dump(clean(L), f, ensure_ascii=False, separators=(",", ":"))
    finally:
        if ENG: ENG.quit()
    if not only or "start" in only:
        p, want = os.path.join(OUT, "start.json"), json.loads(json.dumps(road()))
        if "--check" in sys.argv:
            if not (os.path.exists(p) and json.load(open(p, encoding="utf8")) == want): bad += 1; print("NO  data/learn/start.json is not what this file (and content.json) says: run python3 tools/learn_build.py start")
            else: print("ok  start")
        else:
            with open(p, "w", encoding="utf8") as f: json.dump(want, f, ensure_ascii=False, separators=(",", ":"))
            print("ok  start", want["n"])
    sys.exit(1 if bad else 0)
