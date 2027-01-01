#!/usr/bin/env python3
"""9.141.0 (asked by Kyenzo on 1 January 2027): ten pages that Google can find, each about one thing people search for, each with a free lesson at the end.
Writes guide/<slug>.html and guide/index.html (addresses /guide/<slug> and /guide, rewrites in vercel.json) and the guide part of sitemap.xml.
The words stand in PAGES below. What is checked before a page is written, so nothing on it can be untrue:
  - a line with rep=True must stand, move for move, in his courses (content.json -> trees); a position must come out of one of his free lessons
    (data/learn/*.json) or out of such a line; python-chess plays every move;
  - every claim about a position that can be counted stands in `facts` and is counted (mate, the only check, what a piece attacks, whose move it is);
  - a number of his own games stands in NUM with how it was counted.
Run: python3 tools/guide_pages.py            (writes)      python3 tools/guide_pages.py --check   (only checks that the files are up to date)"""
import html, json, os, re, sys
import chess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RD = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read()
SITE = 'https://lanckrietchess.com'; MADE = '2027-01-01'
# his own rated rapid and blitz games until 1 January 2027 (branch master-data, tools/master_games.py)
NUM = {'adv_n': 570, 'exc_n': 851, 'caro_n': 1924, 'caro_w': 982, 'caro_d': 77, 'caro_l': 865,      # Black, 1.e4 c6
       'vg_n': 380, 'vg_w': 229, 'vg_d': 12, 'vg_l': 139,              # White, 1.e4 e5 2.Nc3 and 3.f4
       'lost': 2340, 'one': 1042, 'piece': 559, 'threat': 436}         # data/lost-games.json
TREES = json.loads(RD('content.json'))['trees']
LESSON = {s['f'].split(' ')[0] for k in ('think', 'openings', 'plans', 'endgames', 'review', 'time') for s in json.loads(RD('data/learn/%s.json' % k))['steps'] if s.get('f')}
_app = RD('app.html'); _p = _app[_app.index('const PIECE_SVG={'):]; _p = _p[:_p.index('};')]
PIECES = {k: re.sub(r'^<svg[^>]*>|</svg>$', '', v) for k, v in re.findall(r"(w[KQRBNP]|b[KQRBNP]):'(<svg.*?</svg>)'", _p)}
assert len(PIECES) == 12

def moves(line): return re.sub(r'\d+\.+\s*', '', line).split()
def in_course(line):
    for t in TREES:
        n = t['tree']
        for w in moves(line):
            x = next((y for y in n if y['m'].rstrip('+#') == w.rstrip('+#')), None)
            if x is None: break
            n = x.get('c') or []
        else: return True
    return False
def play(line, b=None):
    b = b or chess.Board()
    for m in moves(line): b.push_san(m)
    return b

def board_svg(b, flip=False, last=None, arrows=(), marks=()):
    xy = lambda q: ((7 - q % 8) if flip else q % 8, (q // 8) if flip else 7 - q // 8)
    h = ['<svg viewBox="0 0 360 360" aria-hidden="true">', '<rect width="360" height="360" fill="#dbe4ee"/>', '<path fill="#7f95ad" d="%s"/>' % ''.join('M%d %dh45v45h-45z' % (f * 45, r * 45) for r in range(8) for f in range(8) if (r + f) % 2)]
    for q in (last or ()): x, y = xy(q); h.append('<rect x="%d" y="%d" width="45" height="45" fill="#fde047" opacity=".5"/>' % (x * 45, y * 45))
    for q in marks: x, y = xy(chess.parse_square(q)); h.append('<rect x="%d" y="%d" width="45" height="45" fill="#38bdf8" opacity=".55"/>' % (x * 45, y * 45))
    for q, p in b.piece_map().items(): x, y = xy(q); h.append('<use href="#%s" x="%d" y="%d" width="45" height="45"/>' % (('w' if p.color else 'b') + p.symbol().upper(), x * 45, y * 45))
    for a in arrows:
        (x1, y1), (x2, y2) = xy(chess.parse_square(a[:2])), xy(chess.parse_square(a[2:4])); x1, y1, x2, y2 = [v * 45 + 22.5 for v in (x1, y1, x2, y2)]; L = ((x2 - x1) ** 2 + (y2 - y1) ** 2) ** .5; ux, uy = (x2 - x1) / L, (y2 - y1) / L; ex, ey = x2 - ux * 15, y2 - uy * 15
        h.append('<path d="M%.1f %.1fL%.1f %.1f" stroke="#15803d" stroke-width="7" stroke-linecap="round" opacity=".85"/><path d="M%.1f %.1fL%.1f %.1fL%.1f %.1fz" fill="#15803d"/>' % (x1, y1, ex - ux * 2, ey - uy * 2, x2 - ux * 3, y2 - uy * 3, ex - ux * 2 - uy * 9, ey - uy * 2 + ux * 9, ex - ux * 2 + uy * 9, ey - uy * 2 - ux * 9))
    return ''.join(h) + '</svg>'

def words(b):
    return 'White: ' + ', '.join('%s %s' % (chess.piece_name(p.piece_type), chess.square_name(q)) for q, p in sorted(b.piece_map().items()) if p.color) + '. Black: ' + ', '.join('%s %s' % (chess.piece_name(p.piece_type), chess.square_name(q)) for q, p in sorted(b.piece_map().items()) if not p.color) + '.'

def B(cap, line='', fen='', then='', flip=False, arrows=(), marks=(), rep=True, facts=()):
    """one board: a line of his courses, or a position of a free lesson with the moves after it"""
    if line:
        if rep: assert in_course(line), 'not in his courses: ' + line
        b = play(line)
    else:
        assert fen.split(' ')[0] in LESSON, 'not out of a lesson: ' + fen
        b = chess.Board(fen)
    if then: play(then, b)
    for f in facts: assert f(b), (cap, b.fen())
    last = (b.peek().from_square, b.peek().to_square) if b.move_stack else None
    return '<figure><div class="bd" role="img" aria-label="%s">%s</div><figcaption>%s</figcaption></figure>' % (html.escape(words(b), True), board_svg(b, flip, last, arrows, marks), cap), {('w' if p.color else 'b') + p.symbol().upper() for p in b.piece_map().values()}

at = lambda q: chess.parse_square(q)
mate = lambda b: b.is_checkmate()
white = lambda b: b.turn == chess.WHITE
black = lambda b: b.turn == chess.BLACK
def only_check(uci): return lambda b: [m.uci() for m in b.legal_moves if b.gives_check(m)] == [uci]
def attacks(a, *qs): return lambda b: all(at(q) in b.attacks(at(a)) for q in qs)
def no_moves(q): return lambda b: not [m for m in b.legal_moves if m.from_square == at(q)]
def mates(uci): return lambda b: (b.push_uci(uci), b.is_checkmate(), b.pop())[1]
def other(f):
    """the claim counts for the side that is not to move"""
    def g(b): c = b.copy(); c.turn = not c.turn; return f(c)
    return g

T29 = '3r1r2/2q2n1k/p2Np1pp/1p1b4/6Q1/P1P3RP/1P3PPB/6K1 w - - 0 29'; COLLE = '1.d4 d5 2.Nf3 Nf6 3.e3 e6 4.Bd3 c5 5.c3 Nc6 6.Nbd2 Bd6 7.O-O O-O'
ADV = '1.e4 c6 2.d4 d5 3.e5 c5'; TART = '1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Nxf6+ exf6'; LOSS = 'r2q1rk1/pp1nbppp/5n2/3pp1N1/7Q/8/PPPP1PPP/RNB1K2R b KQ - 5 10'; PLAN = 'r1bq1rk1/pp3ppp/2n1pn2/2bp4/8/2PBPN2/PP1N1PPP/R1BQ1RK1 w - - 0 9'

PAGES = [
 dict(slug='chess-thinking-system', lesson='think', t='A chess thinking system: four questions for every move', d='Move, Specifics, Priorities, Calculation: the four questions I ask on every move, explained on one position from my own game. With a free lesson to try it yourself.',
  h='A thinking system for chess: four questions, always in the same order', lead='Most players know what a fork is. They still lose to one, because on that move they were thinking about something else. A thinking system fixes that: you ask the same questions every time, so you don’t have to remember to look.',
  body=[('p', 'I went from 304 to 2105 on Chess.com with four questions. I call them MSPC: <b>Move, Specifics, Priorities, Calculation</b>. Here they are on a position from one of my own games. You’re White, and Black just took your rook on f7 with his knight.'),
   ('b', B('White to move. Look for ten seconds before you read on.', fen=T29, facts=[white, only_check('g4g6'), lambda b: (b.push_uci('g4g6'), [m.uci() for m in b.legal_moves] == ['h7h8'], b.pop())[1]])),
   ('h', '1. Move: what did their last move change?'), ('p', 'Before you think about your move, look at theirs. Every move does two things: it goes somewhere, and it leaves something behind. His knight came from e5, and on e5 it was guarding the pawn on g6. Now that guard is gone.'), ('p', 'If you only keep one question, keep this one. It also tells you what they want to do next.'),
   ('h', '2. Specifics: what is special here?'), ('p', 'Look at the kings, at loose pieces, at open lines. Here your queen and your rook stand on the same line, the g-file, and it runs straight past his king. That tells you where to play. It is not a move yet, it is a direction.'),
   ('h', '3. Priorities: checks, captures, attacks'), ('p', 'Now you look for moves, and you start with the ones they have to answer. Checks first, then captures, then attacks. In this position White has exactly one check: queen takes g6, on the pawn that just lost its guard.'),
   ('h', '4. Calculation: only the move that matters'), ('p', 'Most people start here, with ten moves in their head at once. You start with one. Queen takes g6, the king has to go to h8, and the queen on g7 is mate. You never had to take the rook back.'),
   ('b', B('1.Qxg6+ Kh8 2.Qg7#. Three moves to calculate, because the first three questions did the work.', fen=T29, then='Qxg6+ Kh8 Qg7#', facts=[mate])),
   ('h', 'Isn’t that slow?'), ('p', 'In the beginning, yes. After a while you ask them without noticing. In a blitz game you don’t have time for all four on every move, so keep the first one: what did their last move change? That one takes two seconds.'),
   ('h', 'How to learn it'), ('ul', ['Use it in slow games first, 10 minutes or longer.', 'After a loss, find the move that lost, and write down which of the four questions you skipped.', 'You will see the same letter come back. That is what you train.'])],
  faq=[('Does this work under 1000?', 'That is where it helps the most. Under 1000, games are decided by simple things: a piece that can be taken, a threat nobody saw. The first question finds them.'), ('What if I find nothing with checks, captures and attacks?', 'Then you need a plan instead of a tactic. I use <a href="/guide/how-to-make-a-plan-in-chess">two questions for that</a>.')]),
 dict(slug='stop-blundering', lesson='think', t='How to stop blundering in chess: one look before every move', d='I counted what lost 2,340 of my own rated games. Almost half were lost to something I could see one move ahead. This is the check that stops it, with a free lesson.',
  h='How to stop blundering in chess', lead='A blunder is almost never a hard move you didn’t know. It is an easy thing you didn’t look at.',
  body=[('p', 'I let the computer check my own rated games and counted what lost them. Of {lost:,} lost games, {one:,} were lost to a mistake you could see <b>one move ahead</b>. In {piece} games I put or left a piece where they could take it. In {threat} games I didn’t see what their last move threatened.'),
   ('p', 'So the cure is not more puzzles. It is one look, at the right moment.'),
   ('h', 'What it looks like'), ('p', 'This is a game I lost when I was rated 573. I’m Black, and I was winning. His knight just came to g5.'),
   ('b', B('Black to move. What does White want?', fen=LOSS, flip=True, facts=[black, attacks('h4', 'h7')])),
   ('p', 'I saw his queen and wanted to attack it, so I played my knight from f6 to e4. But that knight was the only thing that stopped queen takes h7. One move later it was mate.'),
   ('b', B('10...Ne4 11.Qxh7#. The mate was on the board before I moved.', fen=LOSS, then='Ne4 Qxh7#', flip=True, facts=[mate])),
   ('h', 'The check, in this order'), ('ul', ['<b>What did their last move attack?</b> Follow the lines of the piece that just moved.', '<b>What did it uncover?</b> A piece that moves away opens a line behind it.', '<b>Does the piece I want to move guard something?</b> That was my mistake here.', '<b>After my move: which checks and captures do they have?</b> Look at all of them, also the silly ones.']),
   ('h', 'When to do it'), ('p', 'On every move, and above all when you’re winning and when you’re excited about your own idea. That is when you stop looking at theirs.'),
   ('h', 'How long does it take before it sticks?'), ('p', 'Longer than a day, and it goes faster when you train on your own mistakes. Take the last five games you lost, find the move, and ask which of the four lines above would have caught it. You will see that it is mostly the same one.')],
  faq=[('Do puzzles help against blunders?', 'They help you see patterns. But in a puzzle somebody tells you there is something to find. In a game nobody does. That is why I train the question and not only the answer.'), ('I blunder when I have little time. What then?', 'Then the clock is the first problem. Play games with an extra few seconds per move for a while, so there is always time for one look.')]),
 dict(slug='chess-openings-for-beginners', lesson='openings', t='Chess openings for beginners: one picture instead of ten lines', d='You don’t need ten openings. You need one set-up you understand, with both colours. This is the one I use, move by move, with a free lesson to learn it by heart.',
  h='Chess openings for beginners: learn one picture', lead='Most people forget their opening because they learn moves. I learn one picture, and I use it as White and as Black.',
  body=[('h', 'What an opening has to do'), ('p', 'Three things: pawns in the centre, your knights and bishops out, your king safe. That is it. You don’t win games in the opening at this level. You reach a position you know, and the other one doesn’t.'),
   ('h', 'As White: the Colle'), ('p', 'Three pawns in a small triangle on c3, d4 and e3. Both knights out, the bishop on d3, castled. You can play these moves against almost everything Black does.'),
   ('b', B('The Colle after seven moves. Take a good look, this is the picture.', line=COLLE, facts=[white])),
   ('p', 'The plan is always the same too: push the e-pawn to e4, and your pieces wake up. <a href="/guide/colle-system">More about the Colle</a>.'),
   ('h', 'As Black against 1.d4: the same triangle'), ('p', 'Pawns on c6, d5 and e6, both knights out, the bishop on d6, castled. You know this picture already, only the colour changed. It is called the Semi-Slav.'),
   ('b', B('The Semi-Slav. Turn the board around in your head and it is the Colle.', fen='r1bq1rk1/pp1n1ppp/2pbpn2/3p4/2PP4/2NBPN2/PPQ2PPP/R1B1K2R w KQ - 0 8', flip=True)),
   ('h', 'As Black against 1.e4: the first two moves stay'), ('p', 'You start with c6 and d5 again. That is the Caro-Kann. When White pushes past you, you hit the pawn that holds his centre together.'),
   ('b', B('1.e4 c6 2.d4 d5 3.e5 c5. Straight at the pawn on d4.', line=ADV, flip=True, facts=[attacks('c5', 'd4')])),
   ('p', '<a href="/guide/caro-kann-for-beginners">The Caro-Kann step by step</a>.'),
   ('h', 'How to learn it without forgetting it'), ('ul', ['Learn the picture first, then the moves that lead to it.', 'Build it from memory once a day for a week. It takes one minute.', 'After every game, check one thing: where did I leave my opening? Learn that one move, not a whole chapter.'])],
  faq=[('Is the Colle a good opening?', 'It is sound, and it gives you the same plan every game. It doesn’t give you an advantage by force. No opening does that against good moves.'), ('When do I need to learn more theory?', 'When you lose games because of the opening. Look at your last ten losses first. In mine it was mostly something else.')]),
 dict(slug='colle-system', lesson='openings', t='The Colle System: set-up, plan and the move that matters', d='The Colle for club players: the seven moves, why the pawn goes to e4, a win from one of my own games, and what to do when Black brings his bishop out early.',
  h='The Colle System: one set-up, one plan', lead='The Colle is an opening you can play from the first evening. Seven moves, almost in any order, and then one plan: the pawn from e3 to e4.',
  body=[('h', 'The set-up'), ('p', 'Pawns on d4, e3 and c3. Knights on f3 and d2. The bishop on d3. Castle. The order is not that important, except for one thing: look at what Black does on move three.'),
   ('b', B('The Colle set-up after seven moves.', line=COLLE, facts=[white])),
   ('h', 'The plan: e3 to e4'), ('p', 'In the set-up one of your pieces does nothing: the bishop on c1. Your own pawns lock it in. The move e4 opens its road, and it threatens to push on to e5, against the knight on f6.'),
   ('p', 'First you take on c5, so that Black can’t take in the centre with his c-pawn. Then the pawn goes.'),
   ('b', B('8.dxc5 Bxc5 9.e4. This is the move the whole set-up was made for.', line=COLLE + ' 8.dxc5 Bxc5 9.e4', facts=[black])),
   ('h', 'What you get for it'), ('p', 'Your bishop on d3 looks straight at h7, next to his king. When the knight on f6 is gone, that is a target. This is from one of my own Colle games:'),
   ('b', B('White to move. The knight that guards his king has left f6.', fen='r4rk1/pbqn1ppp/1pn1p3/2bpP3/8/2PB1N2/PP1NQPPP/R1B1R1K1 w - - 1 13', facts=[white, attacks('d3', 'h7')])),
   ('p', 'Bishop takes h7, check. The king takes. Knight to g5, check. He steps back to g8, and the queen comes to h5 with mate on h7 in the air.'),
   ('b', B('1.Bxh7+ Kxh7 2.Ng5+ Kg8 3.Qh5, and mate on h7 is the threat.', fen='r4rk1/pbqn1ppp/1pn1p3/2bpP3/8/2PB1N2/PP1NQPPP/R1B1R1K1 w - - 1 13', then='Bxh7+ Kxh7 Ng5+ Kg8 Qh5', facts=[other(mates('h5h7'))])),
   ('p', 'Don’t play this sacrifice because it looks nice. Count first: is the knight gone from f6, can your knight reach g5, and can your queen reach h5? If one of them is missing, you wait.'),
   ('h', 'When Black brings his bishop out early'), ('p', 'After 3...Bf5 the bishop on d3 has less to do, because he can trade it. I don’t play the normal set-up then. I hit his centre with 4.c4.'),
   ('b', B('1.d4 d5 2.Nf3 Nf6 3.e3 Bf5 4.c4. His bishop left the queenside, so that is where you play.', line='1.d4 d5 2.Nf3 Nf6 3.e3 Bf5 4.c4', facts=[attacks('c4', 'd5')])),
   ('h', 'Who should play it?'), ('p', 'You, if you want to spend your time on thinking and endgames instead of on theory. Not you, if you want a sharp fight from move three. Then look at <a href="/guide/vienna-gambit">my Vienna Gambit</a>.')],
  faq=[('Does the move order matter?', 'Mostly not. Play d4, Nf3 and e3 first. Then look where his light-squared bishop goes before you play Bd3.'), ('Can I play the Colle against the King’s Indian?', 'You can, but the bishop on d3 then looks at a wall of pawns on g6. Against 1...Nf6 and 2...g6 I take the centre with e4 instead.')]),
 dict(slug='caro-kann-for-beginners', lesson='openings', t='Caro-Kann for beginners: the five things White plays', d='The Caro-Kann explained by somebody who played it in 1,924 rated games: the Advance, the Exchange, 3.Nc3, the Fantasy and 2.Nc3, one clear answer to each.',
  h='The Caro-Kann for beginners', lead='1.e4 c6. It looks small, but it does one thing very well: you get a strong pawn on d5 and your bishop doesn’t get locked in. I played it in {caro_n:,} rated games, from 344 up to 2096.',
  body=[('p', 'The idea is simple. You want a pawn on d5. In the French Defence you prepare that with the e-pawn, and then your bishop on c8 is stuck behind it. With the c-pawn it isn’t. Remember one rule and you understand the whole opening: <b>bishop out first, then e6</b>.'),
   ('h', '1. The Advance: 3.e5'), ('p', 'White takes space. I had it {adv_n} times. Hit his centre at once with 3...c5, bring the knight to c6, and then the bishop comes out to g4 before you play e6.'),
   ('b', B('3.e5 c5 4.c3 Nc6 5.Nf3 cxd4 6.cxd4 Bg4 7.Be2 e6. The bishop is outside the pawns. That is the point.', line=ADV + ' 4.c3 Nc6 5.Nf3 cxd4 6.cxd4 Bg4 7.Be2 e6', flip=True)),
   ('h', '2. The Exchange: 3.exd5 cxd5'), ('p', 'The one I meet the most: {exc_n} times. Calm and equal. Play natural moves: knight to c6, knight to f6. Don’t think it is a draw because it looks the same on both sides.'),
   ('b', B('3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6.', line='1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6', flip=True)),
   ('h', '3. The main line: 3.Nc3'), ('p', 'Take on e4, then attack the knight with yours. When White takes on f6, I take back with the e-pawn. Your pawns are doubled, but your king is very safe and your pieces get free squares: bishop to d6, castle, rook to e8.'),
   ('b', B('3.Nc3 dxe4 4.Nxe4 Nf6 5.Nxf6+ exf6 6.Nf3 Bd6 7.Bd3 O-O 8.O-O Re8.', line=TART + ' 6.Nf3 Bd6 7.Bd3 O-O 8.O-O Re8', flip=True)),
   ('h', '4. The Fantasy: 3.f3'), ('p', 'White wants to keep a big centre and is happy when you take on e4. So don’t. Play 3...e6 and keep the pawn on d5 strong. This is the exception to the rule: the centre first, the bishop later.'),
   ('b', B('3.f3 e6. No hurry, the pawn on d5 is well guarded.', line='1.e4 c6 2.d4 d5 3.f3 e6', flip=True, facts=[attacks('e6', 'd5'), attacks('c6', 'd5')])),
   ('h', '5. The Two Knights: 2.Nc3'), ('p', 'Just play 2...d5 and go on as you know. If he takes, you take back with the c-pawn.'),
   ('h', 'My own result with it'), ('p', '{caro_w} wins, {caro_d} draws and {caro_l} losses in {caro_n:,} rated games. It is no magic. It gives me a position I understand, every time.')],
  faq=[('Is the Caro-Kann too passive?', 'Only when you wait. In the Advance you hit his centre on move three, and in the 3.Nc3 line your rook is on the open e-file on move eight.'), ('What do I play against 1.d4?', 'The same first two moves. 1...c6 and 2...d5 lead to the Slav, and with e6 you get the <a href="/guide/chess-openings-for-beginners">triangle I use with both colours</a>.')]),
 dict(slug='vienna-gambit', lesson='time', t='The Vienna Gambit: the four answers and what to play', d='1.e4 e5 2.Nc3 Nf6 3.f4. I won 229 of my 380 rated games with it. The four answers Black has, and the move I play against each of them.',
  h='The Vienna Gambit', lead='1.e4 e5 2.Nc3 and then the f-pawn: 3.f4. You offer a pawn and you get the centre. I played it in {vg_n} rated games: {vg_w} wins, {vg_d} draws, {vg_l} losses.',
  body=[('b', B('1.e4 e5 2.Nc3 Nf6 3.f4. The knight on c3 already guards e4. That is the difference with the King’s Gambit.', line='1.e4 e5 2.Nc3 Nf6 3.f4', facts=[attacks('c3', 'e4')])),
   ('h', 'If he takes: 3...exf4 4.e5'), ('p', 'The answer I meet the most, and it is what you want. Your e-pawn attacks the knight on f6, and that knight has no good square. It mostly goes back home to g8.'),
   ('b', B('3...exf4 4.e5 Ng8 5.Nf3. Count the pieces: you have two knights out, he has none.', line='1.e4 e5 2.Nc3 Nf6 3.f4 exf4 4.e5 Ng8 5.Nf3', facts=[black])),
   ('p', 'Next comes d4, the bishop on c1 looks at the pawn on f4, and you castle. Don’t hunt for a quick mate. You’re ahead in development, so bring everything out.'),
   ('h', 'The best answer: 3...d5'), ('p', 'Good players hit back in the centre. Take with 4.fxe5, he jumps in with 4...Nxe4, and now 5.Qf3 attacks his knight and keeps an eye on f7.'),
   ('b', B('3...d5 4.fxe5 Nxe4 5.Qf3.', line='1.e4 e5 2.Nc3 Nf6 3.f4 d5 4.fxe5 Nxe4 5.Qf3', facts=[attacks('f3', 'e4', 'f7')])),
   ('h', 'The careful answer: 3...d6'), ('p', 'Develop with 4.Nf3. Nothing is hurried, and your f-pawn can still go to f5 or take on e5 later.'),
   ('h', 'The natural answer: 3...Nc6'), ('p', 'Take on e5. When he takes back with the knight, your d-pawn comes to d4 and chases it away. You get two pawns next to each other in the centre.'),
   ('b', B('3...Nc6 4.fxe5 Nxe5 5.d4. The knight has to move again.', line='1.e4 e5 2.Nc3 Nf6 3.f4 Nc6 4.fxe5 Nxe5 5.d4', facts=[attacks('d4', 'e5')])),
   ('h', 'And if he doesn’t play 2...Nf6?'), ('p', 'Against 2...Nc6 I first bring the bishop to c4 and play the f-pawn a few moves later, when d3 guards the centre.')],
  faq=[('Is the Vienna Gambit sound?', 'Yes. With 3...d5 Black gets an equal game, and there is no refutation. But the answer I meet the most is 3...exf4.'), ('Do I lose a pawn?', 'For a few moves. After 3...exf4 4.e5 Ng8 the pawn on f4 has no friends left, and your bishop on c1 looks straight at it as soon as the d-pawn moves.')]),
 dict(slug='how-to-make-a-plan-in-chess', lesson='plans', t='How to make a plan in chess: two questions', d='No checks, no captures, nothing to attack. What now? Two questions that give you a plan in quiet positions, with three examples from my own games.',
  h='How to make a plan when nothing is happening', lead='You know the feeling: no checks, no captures, nothing to attack. You play a move because you have to, and ten moves later you’re lost. I use two questions for those positions.',
  body=[('h', 'Question 1: which of my pieces does nothing?'), ('b', B('White to move. One of your pieces can’t make a single move. Which one?', fen=PLAN, facts=[white, no_moves('c1')])),
   ('p', 'The bishop on c1. Its own pawn and its own knight lock it in. That is your worst piece, and your worst piece is your plan.'),
   ('h', 'Question 2: which pawn move gives it a job?'), ('p', 'Here it is e4. The road from c1 opens as soon as the knight moves, and the pawn wants to go on to e5, against the knight on f6. One pawn move, and two things happen.'),
   ('b', B('9.e4. The pawn move that wakes up the bishop.', fen=PLAN, then='e4', facts=[black])),
   ('h', 'The same two questions as Black'), ('p', 'Your bishop on b7 looks straight at your own pawn on c6. So which pawn move takes the wall away?'),
   ('b', B('10...c5. The bishop looks all the way to e4, and the pawn attacks White’s centre.', fen='r2qkb1r/1b1n1ppp/p1p1pn2/1p6/3PP3/2NB1N2/PP3PPP/R1BQ1RK1 b kq - 0 10', then='c5', flip=True, facts=[attacks('b7', 'e4'), attacks('c5', 'd4')])),
   ('h', 'Look for the pawn move that does two jobs'), ('p', 'The best ones give your piece a road and attack something at the same time. In this game White’s queen and bishop point at my king, and it looks scary:'),
   ('b', B('29...c5 hits the queen, and the bishop on b7 suddenly looks at g2, next to his king.', fen='4q1k1/pb3p1p/2p2Bp1/5p2/3Q4/8/P1r3PP/3R3K b - - 3 29', then='c5', flip=True, facts=[attacks('c5', 'd4'), attacks('b7', 'g2')])),
   ('h', 'Before you push'), ('ul', ['A pawn move can’t be taken back. Look which squares it leaves behind.', 'Do the safety check first: <a href="/guide/stop-blundering">what does their last move want?</a>', 'If every piece has a job already, ask the question about theirs: which of their pieces is the best, and can I trade it?'])],
  faq=[('Do I need to know pawn structures?', 'It helps, but it comes later. These two questions work in a structure you never saw before.'), ('How many moves ahead should a plan go?', 'Two or three. Make one piece better, look again, and ask the questions again.')]),
 dict(slug='king-and-pawn-endgames', lesson='endgames', t='King and pawn endgames: three pictures instead of counting', d='The square, the king in front of his pawn, and the breakthrough. Three pictures for pawn endgames, with positions from my own games and a free lesson.',
  h='King and pawn endgames without counting', lead='Endgames look like maths: he goes there, I go there, he goes there. I don’t count. I use three pictures.',
  body=[('h', 'Picture 1: the square'), ('p', 'Draw a square from your pawn to the last rank, and just as wide. Is his king in it, or can he step into it now? Then he catches the pawn. Can’t he? Then it becomes a queen.'),
   ('b', B('Black to move. The king on g5 stands inside the square, so he catches the pawn.', fen='8/8/8/6k1/2P5/8/8/K7 b - - 0 1', marks=['c4', 'd4', 'e4', 'f4', 'g4', 'c8', 'd8', 'e8', 'f8', 'g8', 'c5', 'c6', 'c7', 'g5', 'g6', 'g7'], facts=[black])),
   ('p', 'This is from one of my games. I’m Black, and the pawns can take each other. Many players take without thinking.'),
   ('b', B('43...f3! White’s king is outside the square of this pawn. It runs.', fen='8/8/k3p3/8/1K3p2/4P3/8/8 b - - 0 43', then='f3', flip=True, facts=[white])),
   ('h', 'Picture 2: the king first, the pawn second'), ('p', 'When the pawn can’t run alone, the king has to lead. He walks in front and the pawn follows. Here pushing the pawn only draws. The king move wins.'),
   ('b', B('1.Ke5! The kings stand opposite each other and Black has to step aside.', fen='8/4k3/8/3K4/4P3/8/8/8 w - - 0 1', then='Ke5', facts=[black])),
   ('h', 'Picture 3: the breakthrough'), ('p', 'Three pawns against three, and nobody seems to get through. You give two pawns, and the last one has a free road.'),
   ('b', B('1.b6! The pawn in the middle goes first.', fen='8/ppp5/8/PPP5/8/6k1/8/6K1 w - - 0 1', then='b6', facts=[black])),
   ('p', 'If he takes with the a-pawn, you push the c-pawn. If he takes with the c-pawn, you push the a-pawn. One of them always gets through, because his king is far away.'),
   ('h', 'How to train them'), ('p', 'Five minutes, and don’t count. Look at a position, say "in" or "out", and check. After twenty of those you see the square without drawing it.')],
  faq=[('What should I learn first in endgames?', 'The mates with a queen and with a rook, then these three pictures, then rook endgames.'), ('What is the opposition?', 'Two kings that stand opposite each other with one square in between. The one who does not have to move has it. In picture 2 White has it after 1.Ke5.')]),
 dict(slug='how-to-analyze-your-chess-games', lesson='review', t='How to analyze your own chess games in three questions', d='Which move lost, which step did you skip, and what is your rule for the next game? How I review a lost game in two minutes, with an example and a free lesson.',
  h='How to analyze your own chess games', lead='Most people look at the accuracy, scroll past some red moves and start a new game. That is not a review. I use three questions, and it takes two minutes.',
  body=[('h', 'Question 1: which move lost the game?'), ('p', 'One move, not ten. Walk through the game until the point where it was still fine, and the next moment it wasn’t. This is mine, rated 573, as Black:'),
   ('b', B('Black to move. I was winning here. One move later it was over.', fen=LOSS, flip=True, facts=[black])),
   ('p', 'I played the knight from f6 to e4, because I wanted to win his knight on g5. That knight was guarding h7. Queen takes h7, mate.'),
   ('h', 'Question 2: which step did I skip?'), ('p', 'On every move I ask <a href="/guide/chess-thinking-system">four things, in the same order</a>: what did their last move change, what is special here, which checks and captures are there, and what happens after my move. Here I skipped the first one. His knight had just come to g5, and I didn’t ask why.'),
   ('h', 'Question 3: what is my rule for the next game?'), ('p', 'One sentence, so short that you still remember it while you play. Mine was: <b>before I attack, I look at what their last move wants.</b>'),
   ('h', 'Then look for the pattern'), ('p', 'Do this with three lost games. In the three I use in my free lesson I skipped the same step every time. That is why a review is worth more than another game: your losses are not bad luck, they repeat.'),
   ('h', 'What to do with the computer'), ('ul', ['Look yourself first. Two minutes, without the engine.', 'Then turn it on, and only look at the move you picked. Was it really that one?', 'Ignore the small mistakes. Under 1600 they rarely decide a game.'])],
  faq=[('Should I also review games I won?', 'Yes, one in three or so. You often win after a mistake that the other one didn’t see.'), ('How many games a week?', 'Three lost games, done well, teach you more than thirty you only play.')]),
 dict(slug='chess-training-plan', lesson='time', t='A chess training plan for people with little time', d='Three times a week, twenty minutes: one mistake, one opening line, one endgame. A plan for people with a job, school or a family, and a free lesson of five minutes to start with.',
  h='A chess training plan for when you have no time', lead='When I ask people what holds them back, I hear one answer more than any other: time. You don’t need hours. You need three short things, three times a week.',
  body=[('h', 'One session: twenty minutes'), ('ul', ['<b>One mistake (8 minutes).</b> A position from your own lost game. Find the better move before you look.', '<b>One opening line (5 minutes).</b> The line you left in your last game, played from memory.', '<b>One endgame (5 minutes).</b> One picture, played out on the board.', '<b>One sentence (2 minutes).</b> What do I look at in my next game?']),
   ('p', 'And then you play one game, with only that sentence in mind.'),
   ('h', 'What a mistake looks like'), ('p', 'Black just put his rook on e7 and attacks your queen. That was his mistake. Why?'),
   ('b', B('White to move.', fen='r6k/3BrQpp/p2p4/1pp3q1/3bP3/7P/PP4P1/R4R1K w - - 2 27', facts=[white, attacks('e7', 'f7')])),
   ('p', 'His rook was guarding the back rank, and it left. Queen to f8, check. His rook takes, your rook takes back, and it is mate. One position like this a day, and you start to see it in your own games.'),
   ('b', B('27.Qf8+ Rxf8 28.Rxf8#.', fen='r6k/3BrQpp/p2p4/1pp3q1/3bP3/7P/PP4P1/R4R1K w - - 2 27', then='Qf8+ Rxf8 Rxf8#', facts=[mate])),
   ('h', 'What an endgame looks like'), ('p', 'Two rooks against a king. One rook holds a line, the other one gives check. Then they swap. It is called the ladder, and you should be able to do it with ten seconds on your clock.'),
   ('b', B('1.Ra6+, and the king can only go up the board.', fen='8/8/6k1/1R6/R7/8/8/6K1 w - - 0 1', then='Ra6+', facts=[lambda b: b.is_check()])),
   ('h', 'The week'), ('ul', ['<b>Three sessions</b>, on fixed days. A day in your calendar works better than a good intention.', '<b>Two or three slow games.</b> 10 minutes or longer, so you have time to think.', '<b>One review</b> of a lost game, with <a href="/guide/how-to-analyze-your-chess-games">three questions</a>.']),
   ('h', 'What to leave out'), ('p', 'Long opening videos, and blitz until midnight. They feel like training. If you only have twenty minutes, they are the first thing to drop.')],
  faq=[('Is twenty minutes really enough?', 'It is enough to work on the thing that costs you the most games. More time helps too, once this part is a habit.'), ('What should I train first?', 'Whatever loses most of your games. Look at your last ten losses and count. When I was under 800, it was most often a piece I left where they could take it.')]),
]
KIND = {'think': ('Try it yourself: a free lesson of five minutes', 'You solve the position above, and then three harder ones from my games.'), 'openings': ('Learn it by heart in five minutes, free', 'You build the picture from memory, as White and as Black.'), 'plans': ('Practice it in five minutes, free', 'Three positions from my games. No checks, no captures. You only need a pawn.'),
        'endgames': ('Practice the three pictures, free', 'Six minutes, with three endgames from my own games.'), 'review': ('Do one review with me, free', 'Five minutes: one game together, two you do alone.'), 'time': ('Do a whole training in five minutes, free', 'One mistake, one opening, one endgame.')}

CSS = re.search(r'<style>\n(.*?)</style>', RD('compare.html'), re.S).group(1)
CSS = re.sub(r'(?m)^dl\{.*\n|^dt\{.*\n|^dd span\{.*\n|^@media\(max-width:560px\).*\n', '', CSS) + """figure{margin:22px 0 24px}.bd{max-width:400px;border-radius:12px;overflow:hidden;outline:1px solid #26344b}.bd svg{display:block;width:100%;height:auto}figcaption{color:#94a3b8;font-size:15px;margin:10px 0 0;max-width:440px}
.by{color:#94a3b8;font-size:15px;margin:0 0 20px}.lead{font-size:19px;color:#f1f5f9}main ul b{color:#fff}.try{background:#1e293b;border-radius:18px;padding:22px;margin:44px 0 0}.try h2{margin:0 0 6px}.try p{margin:0 0 4px}.try .go{margin:14px 0 8px}
details{border-top:1px solid #26344b}details:last-of-type{border-bottom:1px solid #26344b}summary{cursor:pointer;padding:14px 0;font-weight:700;color:#fff}details p{margin:0 0 16px}.more a{display:block;padding:12px 0;font-weight:600;text-decoration:none}
"""
def page(title, desc, path, body, sym=(), ld='', og='learn', kind=''):
    return ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<meta name="theme-color" content="#0f172a">\n<title>' + html.escape(title, False) + '</title>\n<meta name="description" content="' + html.escape(desc, True) + '">\n<link rel="canonical" href="' + SITE + path
        + '">\n<meta property="og:type" content="article">\n<meta property="og:site_name" content="Lanckriet Chess">\n<meta property="og:title" content="' + html.escape(title, True) + '">\n<meta property="og:description" content="' + html.escape(desc, True) + '">\n<meta property="og:image" content="' + SITE + '/assets/og/' + og + '.jpg?v=1">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:url" content="' + SITE + path
        + '">\n<meta name="twitter:card" content="summary_large_image">\n<link rel="icon" href="/icon-192.png">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,500&family=Schibsted+Grotesk:wght@400;500;600;700;800&display=swap" media="print" onload="this.media=\'all\'">\n'
        + (('<script type="application/ld+json">' + ld + '</script>\n') if ld else '') + '<style>\n' + CSS + '</style>\n</head>\n<body>\n' + ('<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + ''.join('<symbol id="%s" viewBox="0 0 45 45">%s</symbol>' % (k, PIECES[k]) for k in sorted(sym)) + '</svg>\n' if sym else '')
        + '<header><div class="w"><a href="/">Lanckriet Chess</a><a href="/guide">All guides</a></div></header>\n<main class="w">\n' + body + '\n</main>\n<footer><div class="w"><p>© 2027 Kyenzo Lanckriet · <a href="/learn">Free lessons</a> · <a href="/compare">Next to Chess.com</a> · <a href="/privacy">Privacy</a></p></div></footer>\n</body>\n</html>\n')

def build():
    out = {}
    for p in PAGES:
        f = lambda s: re.sub(r'\{([a-z_]+)(:,)?\}', lambda m: format(NUM[m[1]], ',' if m[2] else ''), s)
        sym, h = set(), ['<h1>' + p['h'] + '</h1>', '<p class="by">By Kyenzo Lanckriet, chess coach. 304 to 2105 on Chess.com.</p>', '<p class="lead">' + f(p['lead']) + '</p>']
        for k, v in p['body']:
            if k == 'b': h.append(v[0]); sym |= v[1]
            elif k == 'ul': h.append('<ul>' + ''.join('<li>' + f(x) + '</li>' for x in v) + '</ul>')
            else: h.append('<%s>%s</%s>' % ('h2' if k == 'h' else 'p', f(v), 'h2' if k == 'h' else 'p'))
        kt, kx = KIND[p['lesson']]
        h.append('<section class="try"><h2>' + kt + '</h2><p>' + kx + '</p><a class="go" href="/learn/' + p['lesson'] + '?src=guide">Start the free lesson</a><p class="s m">No account needed. Or <a href="/app.html?start=dm-onboarding&amp;source=guide">let me look at your last lost game</a>, also free.</p></section>')
        h.append('<h2>Questions people ask</h2>' + ''.join('<details><summary>%s</summary><p>%s</p></details>' % x for x in p['faq']))
        i = PAGES.index(p); more = [PAGES[(i + j) % len(PAGES)] for j in (1, 2, 3)]; h.append('<h2>Read next</h2><div class="more">' + ''.join('<a href="/guide/%s">%s</a>' % (x['slug'], x['t']) for x in more) + '</div>')
        ld = json.dumps({'@context': 'https://schema.org', '@type': 'Article', 'headline': p['t'], 'description': p['d'], 'datePublished': MADE, 'dateModified': MADE, 'inLanguage': 'en', 'image': SITE + '/assets/og/learn-%s.jpg' % p['lesson'], 'mainEntityOfPage': SITE + '/guide/' + p['slug'], 'author': {'@type': 'Person', 'name': 'Kyenzo Lanckriet', 'url': SITE}, 'publisher': {'@type': 'Organization', 'name': 'Lanckriet Chess', 'url': SITE}}, ensure_ascii=False)
        assert len(p['t']) <= 66 and 110 <= len(p['d']) <= 190, (p['slug'], len(p['t']), len(p['d']))
        out['guide/' + p['slug'] + '.html'] = page(p['t'], p['d'], '/guide/' + p['slug'], '\n'.join(h), sym, ld, 'learn-' + p['lesson'])
    body = '<h1>Chess guides</h1><p class="lead">Short pages about the things people ask me the most. Every one ends with a free lesson of about five minutes, where you do it yourself.</p><ul>' + ''.join('<li><a href="/guide/%s"><b>%s</b></a><br><span class="m s">%s</span></li>' % (p['slug'], p['t'], p['d']) for p in PAGES) + '</ul><section class="try"><h2>Not sure where to start?</h2><p>Tell me how your chess is going, and I pick the lesson.</p><a class="go" href="/start/guide">Start with one question</a></section>'
    out['guide/index.html'] = page('Chess guides by Kyenzo: thinking, openings, endgames', 'Short, honest chess guides for club players: how to think, how to stop blundering, the Colle, the Caro-Kann, the Vienna Gambit, plans and endgames. Each with a free lesson.', '/guide', body)
    for k, v in out.items():                                                # no dead link between the pages, no word that promises too much
        for u in re.findall(r'href="/guide/([^"#?]+)"', v): assert 'guide/' + u + '.html' in out, (k, u)
        assert not re.search(r'guarantee|for life|forever|secret trick', v, re.I), k
    s = RD('sitemap.xml'); s = re.sub(r'  <url><loc>[^<]*/guide[^<]*</loc>.*?</url>\n', '', s)
    out['sitemap.xml'] = s.replace('  <url><loc>%s/kids</loc>' % SITE, ''.join('  <url><loc>%s%s</loc><priority>0.8</priority></url>\n' % (SITE, u) for u in ['/guide'] + ['/guide/' + p['slug'] for p in PAGES]) + '  <url><loc>%s/kids</loc>' % SITE)
    return out

if __name__ == '__main__':
    o = build(); bad = []
    os.makedirs(os.path.join(ROOT, 'guide'), exist_ok=True)
    for k, v in o.items():
        q = os.path.join(ROOT, k); old = open(q, encoding='utf-8').read() if os.path.exists(q) else ''
        if '--check' in sys.argv:
            if old != v: bad.append(k)
        else: open(q, 'w', encoding='utf-8').write(v)
    print('guide pages:', len(PAGES), 'not up to date: ' + ', '.join(bad) if bad else 'ok'); sys.exit(1 if bad else 0)
