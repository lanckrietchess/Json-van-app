#!/usr/bin/env python3
"""Every answer in data/steps/*.json (LC190, "One step at a time") checked again with python-chess, with rules written separately from the maker (tools/steps_build.mjs).
T: the kind of moment, with Stockfish again. M: every piece that is named can really be won, the taker and "nothing takes back" are true, a mate threat is mate, and no piece that can be won is missing.
S: the feature squares are exactly right, the plan is true of the best move and the two others do not fit. P: every check is there, every capture that does not
lose material, every "attacks the X on y" is true. C: the line is legal and the words are the moves. Run: python3 tests/lc190_truth.test.py [file …]"""
import chess, chess.engine, glob, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); VAL = {1: 1, 2: 3, 3: 3, 4: 5, 5: 9, 6: 0}; NM = {'pawn': 1, 'knight': 2, 'bishop': 3, 'rook': 4, 'queen': 5, 'king': 6}
bad, n = [], 0
def err(f, x, w): bad.append('%s %s: %s | %s' % (f, x['i'], w, x['f']))
def best(b, sq):
    """what the side to move wins at most on this square by taking there, both sides stop when they like (legal moves, so pins and checks count)"""
    ms = [m for m in b.legal_moves if m.to_square == sq and b.piece_at(sq)]
    if not ms: return 0
    low = min(VAL[b.piece_type_at(m.from_square)] for m in ms); top = 0
    for m in ms:
        if VAL[b.piece_type_at(m.from_square)] != low and VAL[b.piece_type_at(m.from_square)] > low + 2: continue
        if m.promotion and m.promotion != 5: continue
        v = VAL[b.piece_type_at(sq)] + (8 if m.promotion else 0); c = b.copy(stack=False); c.push(m); top = max(top, v - best(c, sq))
    return max(0, top)
def nul(b):
    c = b.copy(stack=False); c.push(chess.Move.null()); return c
def won(b, colour):
    """pieces of colour that the other side wins when it is to move"""
    c = b if b.turn != colour else nul(b)
    return {s: best(c, s) for s in chess.SQUARES if c.piece_at(s) and c.piece_at(s).color == colour and c.piece_type_at(s) != 6 and best(c, s) >= 1}
def mates(b): return [m for m in b.legal_moves if (lambda c: (c.push(m), c.is_checkmate())[1])(b.copy(stack=False))]
# T (9.138.0, tools/worth_build.py): how much time is this move worth? Checked again with Stockfish at another depth, when it is there
SF = '/usr/games/stockfish'; ENG = None
def time_worth(F, x, b):
    global ENG
    m = chess.Move.from_uci(x['b']); n = b.legal_moves.count()
    if m not in b.legal_moves: return err(F, x, 'the best move is not legal')
    if x['a'] not in (0, 1, 2) or len(x['y']) < 30: return err(F, x, 'kind or words')
    if x['a'] == 1 and (won(b, b.turn) or won(b, not b.turn) or b.is_check()): err(F, x, 'something hangs')
    if x['a'] == 0 and n > 1 and not (b.is_capture(m) and x['v'][2:4] == x['b'][2:4]): err(F, x, 'not a recapture')
    if x['a'] == 2 and b.is_check(): err(F, x, 'in check')
    if not os.path.exists(SF) or n == 1: return
    if ENG is None: ENG = chess.engine.SimpleEngine.popen_uci(SF)
    R = [(r['pv'][0], r['score'].relative.score(mate_score=10000)) for r in ENG.analyse(b, chess.engine.Limit(depth=16), multipv=min(4, n))]
    if x['a'] == 0:
        o = [v for q, v in R if q.to_square != m.to_square]
        if R[0][0].to_square != m.to_square or (o and R[0][1] - o[0] < 80): err(F, x, 'another move comes close %s' % R)
    if x['a'] == 1 and len(R) == 4 and R[0][1] - R[3][1] > 60: err(F, x, 'the moves are not equal %s' % [v for _, v in R])
    if x['a'] == 2 and (R[0][0] != m or R[0][1] - R[1][1] < 90): err(F, x, 'not the only move %s' % R[:2])
for f in sorted(sys.argv[1:] or glob.glob(os.path.join(ROOT, 'data', 'steps', '*.json'))):
    k = os.path.basename(f)[0].upper(); L = json.load(open(f)); F = os.path.basename(f)
    for x in L:
        n += 1; b = chess.Board(x['f']); me = b.turn; sq = lambda s: chess.parse_square(s)
        if k == 'T': time_worth(F, x, b); continue
        if b.is_check(): err(F, x, 'in check'); continue
        if k == 'M':
            mine, theirs = won(b, me), won(b, not me); mt = mates(nul(b)); got = {(sq(t[0]), t[1]) for t in x['t']}
            want = {(s, 1) for s in mine} | {(s, 0) for s in theirs} | ({(b.king(me), 1)} if mt else set())
            if got != want: err(F, x, 'marks %s, by the rules %s' % (sorted((chess.square_name(s), c) for s, c in got), sorted((chess.square_name(s), c) for s, c in want)))
            for t in x['t']:
                m = re.match(r'(Your|Their) (\w+) on (\w\d): (?:their|your) (\w+) on (\w\d) takes it(.*)', t[2])
                if t[0] == chess.square_name(b.king(me)):
                    if not re.search(r': \S+ would be checkmate\.$', t[2]): err(F, x, t[2])
                    continue
                if not m: err(F, x, 'words ' + t[2]); continue
                c = b if m[1] == 'Their' else nul(b); a, s = sq(m[5]), sq(m[3]); mv = [z for z in c.legal_moves if z.from_square == a and z.to_square == s]
                if not mv or c.piece_type_at(a) != NM[m[4]] or c.piece_type_at(s) != NM[m[2]]: err(F, x, 'cannot be taken like that: ' + t[2]); continue
                d = c.copy(stack=False); d.push(mv[0]); back = any(z.to_square == s for z in d.legal_moves); free = 'nothing takes back' in m[6] or 'for free' in m[6]
                if back == free: err(F, x, 'takes back or not: ' + t[2])
        elif k == 'P':
            chk = {m.uci()[:4] for m in b.legal_moves if b.gives_check(m)}; got = {t[1] for t in x['t'] if t[0] == 'k'}
            if chk != got: err(F, x, 'checks %s, by the rules %s' % (sorted(got), sorted(chk)))
            cap = set()
            for m in b.legal_moves:
                if b.is_capture(m) and not b.gives_check(m) and m.promotion in (None, 5):
                    v = 1 if b.is_en_passant(m) else VAL[b.piece_type_at(m.to_square)] + (8 if m.promotion else 0); c = b.copy(stack=False); c.push(m)
                    if v - best(c, m.to_square) >= 0: cap.add(m.uci()[:4])
            g2 = {t[1] for t in x['t'] if t[0] == 'c'}
            if cap != g2: err(F, x, 'captures %s, by the rules %s' % (sorted(g2), sorted(cap)))
            for t in x['t']:
                m = b.parse_san(t[2])
                if m.uci()[:4] != t[1]: err(F, x, 'the move ' + t[2])
                if t[0] != 'a': continue
                c = b.copy(stack=False); c.push(m); w = re.match(r'attacks the (\w+) on (\w\d)$', t[3]); z = re.match(r'threatens (\S+)#$', t[3])
                if w:
                    if c.piece_type_at(sq(w[2])) != NM[w[1]] or won(c, not me).get(sq(w[2]), 0) < 2: err(F, x, t[2] + ' ' + t[3])
                    if sq(w[2]) in won(b, not me): err(F, x, t[2] + ': that was there already')
                elif z:
                    if not c.is_check() and not any(nul(c).san(q) == z[1] + '#' for q in mates(nul(c))): err(F, x, t[2] + ' ' + t[3])
                else: err(F, x, 'words ' + str(t))
                if best(c, m.to_square) >= 1: err(F, x, t[2] + ' loses the piece')
        elif k == 'C':
            c = b.copy(stack=False)
            for u, s in zip(x['u'], x['s']):
                m = chess.Move.from_uci(u)
                if m not in c.legal_moves or c.san(m) != s: err(F, x, 'line %s %s' % (u, s)); break
                c.push(m)
            if 'x' in x:
                w = won(c, not me); a = sq(x['x'])
                if c.turn != me or set(w) != {a} or w[a] < 2 or c.piece_type_at(a) != NM[x['t']] or m.to_square == a or not any(z.from_square == sq(x['b']) and z.to_square == a for z in c.legal_moves): err(F, x, 'the piece at the end %s, by the rules %s' % (x['x'], {chess.square_name(k): v for k, v in w.items()}))
            elif len(x['u']) not in (3, 5): err(F, x, 'length')
        else:
            P = {c: [s for s in b.pieces(1, c)] for c in (True, False)}; fl = chess.square_file; rk = chess.square_rank
            def passed(s, c): return not any(abs(fl(t) - fl(s)) <= 1 and (rk(t) > rk(s) if c else rk(t) < rk(s)) for t in P[not c])
            q = {'passed': {s for c in P for s in P[c] if passed(s, c)}, 'isolated': {s for c in P for s in P[c] if not any(abs(fl(t) - fl(s)) == 1 for t in P[c])},
                 'doubled': {s for c in P for s in P[c] if sum(fl(t) == fl(s) for t in P[c]) > 1},
                 'loose': {s for s in chess.SQUARES if b.piece_at(s) and b.piece_type_at(s) not in (1, 6) and not b.attackers(b.color_at(s), s)}}
            if x['k'] == 'open':
                op = {'abcdefgh'[i] for i in range(8) if not any(fl(s) == i for c in P for s in P[c])}
                if op != set(x['sq']): err(F, x, 'open files')
            elif {sq(s) for s in x['sq']} != q[x['k']]: err(F, x, x['k'] + ' %s, by the rules %s' % (x['sq'], [chess.square_name(s) for s in q[x['k']]]))
            m = chess.Move.from_uci(x['b']); pc = b.piece_type_at(m.from_square); mat = lambda c: sum(VAL[b.piece_type_at(s)] for s in chess.SQUARES if b.color_at(s) == c and b.piece_at(s)); c = b.copy(stack=False); c.push(m)
            opn = lambda i: not any(fl(s) == i for y in P for s in P[y]); t = {'passer': pc == 1 and passed(m.from_square, me), 'kingin': pc == 6 and not (b.pieces(4, True) | b.pieces(4, False) | b.pieces(5, True) | b.pieces(5, False)),
                 'file': pc in (4, 5) and opn(fl(m.to_square)), 'trade': b.is_capture(m) and mat(me) - mat(not me) >= 2, 'defend': any(v >= 2 for v in won(b, me).values()) and not any(v >= 2 for v in won(c, me).values()),
                 'attack': any(v >= 2 for v in won(c, not me).values()) and not any(v >= 2 for v in won(b, not me).values()), 'castle': b.is_castling(m)}
            if not t[x['p']]: err(F, x, 'the plan %s is not true of %s' % (x['p'], x['b']))
            no = {'passer': not any(passed(s, me) for s in P[me]), 'trade': mat(me) - mat(not me) <= -2, 'kingin': bool(b.pieces(5, True) | b.pieces(5, False)), 'file': not any(opn(i) for i in range(8)), 'defend': not won(b, me), 'castle': not (b.castling_rights & chess.BB_RANK_1 if me else b.castling_rights & chess.BB_RANK_8)}
            for o in x['o']:
                if o != x['p'] and not no.get(o): err(F, x, 'the other plan %s could fit too' % o)
            if len(set(x['o'])) != 3 or x['p'] not in x['o']: err(F, x, 'the three plans')
print('%d positions, %d wrong' % (n, len(bad)))
for e in bad[:int(os.environ.get('SHOW', 12))]: print('  ' + e[:360])
if ENG: ENG.quit()
sys.exit(1 if bad or not n else 0)
