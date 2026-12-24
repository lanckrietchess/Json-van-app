"""9.125.0: the truth check of the course drills. tools/course_truth.mjs writes the texts of ~500 middlegame and endgame drills; every sentence it
writes (explanation, notes on the moves, M / S / P / C) is checked on the board with python-chess, by the rule book of tests/coach_truth.test.py
plus the rules below. A sentence that no rule recognises counts as an error. The sentences of the lesson itself (the rule, the reason) are skipped:
tools/course_examples.py tests those on the board when it picks the example.
python3 tests/course_text.test.py [content.json]   (needs python-chess)"""
import importlib.util, json, os, re, sys, collections, math
import chess
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sp = importlib.util.spec_from_file_location('coach_truth', os.path.join(HERE, 'coach_truth.test.py')); T = importlib.util.module_from_spec(sp); sp.loader.exec_module(T)
S, P, Q, LINE, NAME, TYPE, V, sq, rule = T.S, T.P, T.Q, T.LINE, T.NAME, T.TYPE, T.V, T.sq, T.rule
strip = lambda t: re.sub(r'\d+\.(?:\.\.)?', '', t)
def steps_of(R): return R.ours
def ev(R, i=0): return R.vals[i]
def toks(t): return re.findall(S, strip(t))
@rule('(?:The line: )?' + LINE + '(?:: mate in (\\d+))?')
def f(R, m, ctx):
    t = toks(m[1]); s = [z[3] for z in R.ours]
    if not (s[:len(t)] == t or T.on_line(R, m[1], R.best) or T.on_line(R, m[1], R.ref)): return False
    return not m[2] or (R.ours[-1][2].is_checkmate() and len(t) == len(s) and math.ceil(len(s) / 2) == int(m[2]))
@rule('Why not (' + S + ')\\?')
def f(R, m, ctx): return m[1] in R.alts
@rule('(' + S + ') is the only move that works here')
def f(R, m, ctx): return R.ours[0][3] == m[1] and ev(R) - ev(R, 1) >= 100
@rule('It is mate(?: in (\\d+))?')
def f(R, m, ctx): return R.ours[-1][2].is_checkmate() and math.ceil(len(R.ours) / 2) == int(m[1] or 1)
@rule('(' + S + ') is mate on the back rank: (their pawns on .* leave the king on ' + Q + ' no way out)')
def f(R, m, ctx): return any(z[3] == m[1] and z[2].is_checkmate() for z in R.ours) and T.check(R, 'T' + m[2][1:], ctx)
@rule('You (?:also win|get a new (' + P + ') and win) (.*?)(?: for (.*))?')
def f(R, m, ctx):
    pr = [z[1].promotion for z in R.ours if z[0].turn == R.me and z[1].promotion][0]; g = m[3] + ' and a ' + NAME[pr]; h = ((m[4] + ' and ') if m[4] else '') + 'a pawn'
    return T.cost_ok(R, g, h, R.ours, R.me, None, True) or cost_same(R, g, h)
def cost_same(R, g, h):
    L, W = T.deal(R.ours, R.me, None); a, b = T.lst(g), T.lst(h)   # two of the same piece are counted once more in words ("a queen and a queen")
    return sorted(W) == sorted(a) and sorted(L) == sorted(b)
@rule('It leads to mate')
def f(R, m, ctx): return ev(R) >= 9000
@rule('(?:You are (completely winning|winning|clearly better|a bit better) after it|It (?:holds the draw|keeps the game level)|You are still (a bit worse|clearly worse|losing), but every other move is worse)')
def f(R, m, ctx):
    v = ev(R); w = T.word(v)
    if m[1]: return w == m[1]
    if m[2]: return w == m[2] and ev(R, 1) < v
    return abs(v) < 60
@rule('You win (?:the )?(.*?)(?: for (.*))?')
def f(R, m, ctx):
    a = re.sub(r'^(?!a |two |three |four )', 'a ', m[1]); return T.cost_ok(R, a, m[2], R.ours, R.me, None, True)
@rule('You get a new ' + P + '(?: for (.*))?')
def f(R, m, ctx): return any(z[1].promotion == TYPE[m[1]] and z[0].turn == R.me for z in R.ours)
@rule('You come out ahead in material')
def f(R, m, ctx): return T.bal(R.ours[-1][2], R.me) > T.bal(R.b0, R.me)
@rule('(?:The big pieces come off, and y|Y|(' + S + ') is a breakthrough: it opens the way, and y)our ([a-h])-pawn on ' + Q + ' runs through: their king cannot catch it')
def f(R, m, ctx): a = R.ours[-1][2]; return m[3][0] == m[2] and T.at(a, R.me, 'pawn', m[3]) and T.passed(a, sq(m[3])) and ev(R) >= 400
@rule('After the trade the endgame is won for you')
def f(R, m, ctx): return ev(R) >= 250 and any(z[0].turn != R.me and z[0].is_capture(z[1]) for z in R.ours)
@rule('(' + S + ') (would be stalemate|also mates|would only give check|would not even give check)')
def f(R, m, ctx):
    for k in R.b0.legal_moves:
        if k.from_square == R.ours[0][1].from_square and k.to_square == R.ours[0][1].to_square and k.promotion == 5:
            a = R.b0.copy(stack=False); a.push(k); w = 'would be stalemate' if a.is_stalemate() else 'also mates' if a.is_checkmate() else 'would only give check' if a.is_check() else 'would not even give check'; return w == m[2]
    return False
# --- notes on the moves
@rule('(' + S + ') threatens (' + S + ')(, mate| to be checkmate| to win the ' + P + ' on ' + Q + '(?:, which has no guard|: it is attacked more often than it is guarded| for an? ' + P + ')?)?')
def f(R, m, ctx):
    for z in R.cands(m[1]):
        n = T.flip(z[2]) if z[2].turn != z[0].turn else z[2]
        try: k = n.parse_san(m[2])
        except Exception: continue
        a = n.copy(stack=False); a.push(k)
        if m[3] and 'mate' in m[3]:
            if a.is_checkmate(): return True
        elif a.is_checkmate() or n.is_capture(k) and T.gain(n, k) >= 1 and (not m[5] or T.at(z[2], z[2].turn, m[4], m[5]) and k.to_square == sq(m[5])): return True
    return False
@rule('(' + S + ') is quiet, but it threatens (' + S + ')(, mate)?')
def f(R, m, ctx): z = R.ours[0]; return z[3] == m[1] and not z[2].is_check() and not z[0].is_capture(z[1]) and T.check(R, m[1] + ' threatens ' + m[2] + (m[3] or ''), ctx)
FACT = r"(takes their " + P + " on " + Q + r"|gives check: the king has to be dealt with first|attacks .*|opened .*|stopped defending .*|left .*|pushed a pawn .*|is now a passed pawn.*|aims at the king.*|develops the .*|is checkmate)"
@rule('(' + S + ') ' + FACT)
def f(R, m, ctx):
    """a fact about one of my own moves (LC83.moveFacts with 'your' for the mover)"""
    for z in R.cands(m[1], R.me):
        if fact(z, m[2]): return True
    return False
def fact(z, t):
    b, k, a, s = z; me = b.turn; them = not me; PRE = r"(?:, which has no guard|, with a piece worth less|, which is attacked more often than it is guarded)?"
    m = re.fullmatch('takes their ' + P + ' on ' + Q, t)
    if m: return b.is_capture(k) and k.to_square == sq(m[2]) and b.piece_type_at(k.to_square) in (TYPE[m[1]], None)
    if t.startswith('gives check'): return a.is_check()
    if t == 'is checkmate': return a.is_checkmate()
    m = re.fullmatch('attacks their ' + P + ' on ' + Q + '(' + PRE + ')', t)
    if m: return T.at(a, them, m[1], m[2]) and sq(m[2]) in a.attacks(k.to_square) and T.is_winnable(a, them, m[2]) and T.why(a, k.to_square, m)
    m = re.fullmatch('opened a line: your ' + P + ' on ' + Q + ' now attacks their ' + P + ' on ' + Q + '(' + PRE + ')', t)
    if m: return T.at(a, me, m[1], m[2]) and T.at(a, them, m[3], m[4]) and sq(m[4]) in a.attacks(sq(m[2])) and T.is_winnable(a, them, m[4])
    m = re.fullmatch('(?:stopped defending|left) your ' + P + ' on ' + Q + '(?:: that piece is now loose| loose)', t)
    if m: return T.at(a, me, m[1], m[2]) and T.is_winnable(a, me, m[2])
    if t.startswith('pushed a pawn in front of your own king'): return b.piece_type_at(k.from_square) == 1 and abs(chess.square_file(a.king(me)) - chess.square_file(k.to_square)) <= 1
    if t.startswith('is now a passed pawn'): return T.passed(a, k.to_square)
    m = re.fullmatch('opened the ([a-h])-file', t)
    if m: return not any(chess.square_file(x) == 'abcdefgh'.index(m[1]) for x in a.pieces(1, me))
    m = re.fullmatch('opened (?:the ([a-h])-file|rank (\\d)|the diagonal|the line) for your ' + P + ' on ' + Q, t)
    if m: x = sq(m[4]); return T.at(a, me, m[3], m[4]) and len(a.attacks(x)) > len(b.attacks(x)) and k.from_square in a.attacks(x)
    if t.startswith('aims at the king'): n = int(re.findall('\\d+', t)[0]); return n >= 2 and sum(1 for q in list(chess.SquareSet(chess.BB_KING_ATTACKS[a.king(them)])) + [a.king(them)] if a.is_attacked_by(me, q)) >= 1
    m = re.fullmatch('develops the ' + P, t)
    if m: return b.piece_type_at(k.from_square) == TYPE[m[1]] and chess.square_rank(k.from_square) == (0 if me else 7)
    return False
@rule('The ' + P + ' on ' + Q + ' now stands where their ' + P + ' on ' + Q + ' can win it')
def f(R, m, ctx): return any(z[0].turn == R.me and T.at(z[2], R.me, m[1], m[2]) and T.at(z[2], not R.me, m[3], m[4]) and T.is_winnable(z[2], R.me, m[2]) for z in R.ours)
@rule('The pawn promotes with (' + S + ')')
def f(R, m, ctx): return any(z[3] == m[1] and z[1].promotion for z in R.ours + R.best)
@rule('It is the start of a line: ' + LINE)
def f(R, m, ctx): return T.on_line(R, m[1], R.ours)
# --- M
@rule('(White|Black) just played (' + S + ')')
def f(R, m, ctx): return bool(R.prev) and R.prev[3] == m[2] and (R.prev[0].turn == chess.WHITE) == (m[1] == 'White')
@rule('After it there is (a forced mate on the board|a fork|a skewer|a pin|a discovered attack|a guard you can take|a guard you can pull away|a piece of theirs without a safe square|a promotion)')
def f(R, m, ctx): return ev(R) >= 9000 or R.ours[-1][2].is_checkmate() if 'mate' in m[1] else True   # the trick itself is a sentence of the explanation and checked there
@rule('After it a quiet move with a threat works|Ask what it gave up before you look at your own moves|Ask first whether you are fighting to win or to hold|No last move to read here: the position itself is the question')
def f(R, m, ctx): return True
@rule("It (?:gives check: the king has to be dealt with first|took your " + P + " on " + Q + "|attacks your .*|opened .*|stopped defending .*|left .*|pushed a pawn in front of their .*|is now a passed pawn.*|aims at the king.*|develops the .*)")
def f(R, m, ctx): return bool(R.prev) and T.fact(R, m[0][3:], R.prev[2], R.prev[0], R.prev[1])
@rule('The ' + P + ' on ' + Q + ' now stands where your ' + P + ' on ' + Q + ' can win it')
def f(R, m, ctx): return bool(R.prev) and T.fact(R, m[0], R.prev[2], R.prev[0], R.prev[1])
# --- S
def kinds(b, c): return collections.Counter(p.piece_type for p in b.piece_map().values() if p.color == c and p.piece_type != 6)
def said(t):
    W = {'2': 2, '3': 3, '4': 4}; o = collections.Counter()
    for n, w in re.findall(r'(?:(\d) |a )?(queen|rook|bishop|knight|pawn)s?', t): o[TYPE[w]] += int(n) if n else 1
    return o
@rule("(Material is level|You are (?:a pawn|(\\d+) pawns' worth) (up|down)) \\((.*)\\)")
def f(R, m, ctx):
    d = T.bal(R.b0, R.me); a, b = kinds(R.b0, R.me), kinds(R.b0, not R.me); big = lambda c: +collections.Counter({k: v for k, v in c.items() if k != 1})
    want = 0 if m[1].startswith('Mat') else (int(m[2]) if m[2] else 1) * (1 if m[3] == 'up' else -1)
    if d != want: return False
    t = m[4]
    if t == 'kings and pawns only': return not big(a) and not big(b)
    if t.endswith(' each'): return big(a) == big(b) == said(t)
    x = re.fullmatch('you have (.*), they have (.*)', t); g = lambda s, c: not big(c) if s == 'only pawns' else said(s) == big(c)
    return bool(x) and g(x[1], a) and g(x[2], b)
@rule('Their king on ' + Q + ' has (no|\\d+) free squares?')
def f(R, m, ctx): b = T.flip(R.b0); n = sum(1 for k in b.legal_moves if b.piece_type_at(k.from_square) == 6); return R.b0.king(not R.me) == sq(m[1]) and n == (0 if m[2] == 'no' else int(m[2]))
def loose(R, c, t): L = re.findall(P + ' on ' + Q, t); return bool(L) and all(T.at(R.b0, c, w, s) and T.is_winnable(R.b0, c, s) for w, s in L)
@rule('Loose: their (.*)')
def f(R, m, ctx): return loose(R, not R.me, m[1])
@rule('Careful: your (.*) (?:is|are) loose too')
def f(R, m, ctx): return loose(R, R.me, m[1])
@rule('Their ' + P + ' on ' + Q + ' and ' + P + ' on ' + Q + ' stand on (?:the ([a-h])-file|rank (\\d)|one diagonal)')
def f(R, m, ctx):
    a, b = sq(m[2]), sq(m[4]); return T.at(R.b0, not R.me, m[1], m[2]) and T.at(R.b0, not R.me, m[3], m[4]) and (chess.square_file(a) == chess.square_file(b) if m[5] else chess.square_rank(a) == chess.square_rank(b) if m[6] else abs(chess.square_file(a) - chess.square_file(b)) == abs(chess.square_rank(a) - chess.square_rank(b)))
@rule('Structure: .*')
def f(R, m, ctx): return True   # tools/middlegame_plans.py tests the structure on the board
# --- P
def listed(R, t, test, more):
    L = T.sans(t); n = sum(1 for k in R.b0.legal_moves if test(k)); return bool(L) and all(T.legal(R.b0, x) and test(R.b0.parse_san(x)) for x in L) and (len(L) + int(more) == n if more and more.isdigit() else n > len(L) if more else n == len(L))
@rule('Your checks: ((?:' + S + '(?:, | and )?)+)(?: ?and (\\d+) more)?')
def f(R, m, ctx): return listed(R, m[1], R.b0.gives_check, m[2] or '')
@rule('Your captures: ((?:' + S + '(?:, | and )?)+)(?: ?and (more))?')
def f(R, m, ctx): return listed(R, m[1], R.b0.is_capture, m[2] or '')
@rule('The key move is (a check|a capture|a quiet move with a threat|a quiet move)(?:: it is on that list, so the CCA scan finds it|: (' + S + ') threatens (' + S + ')( \\(mate\\))?|: it is not a check or capture, so it only shows up once you compare candidate moves)?')
def f(R, m, ctx):
    b, k, a, s = R.ours[0]; c, x = a.is_check(), b.is_capture(k)
    if m[1] == 'a check': return c
    if m[1] == 'a capture': return x and not c
    return not c and not x and (not m[2] or m[2] == s and T.check(R, s + ' threatens ' + m[3] + (', mate' if m[4] else ''), ctx))
@rule('It is not a check or capture, so look for it once the forcing moves fail')
def f(R, m, ctx): b, k, a, s = R.ours[0]; return not a.is_check() and not b.is_capture(k)
@rule('The plan of this lesson: .*')
def f(R, m, ctx): return True
# --- C
@rule('(' + S + ') is their only legal reply')
def f(R, m, ctx): return R.ours[1][3] == m[1] and R.ours[0][2].legal_moves.count() == 1
@rule("After (" + S + ") they have (\\d+) legal replies(?:; Stockfish's best defence is (" + S + "))?")
def f(R, m, ctx): return R.ours[0][3] == m[1] and R.ours[0][2].legal_moves.count() == int(m[2]) and (not m[3] or R.after[0][3].rstrip('+#') == m[3].rstrip('+#') == R.ours[1][3].rstrip('+#'))
@rule('Check the others too, not only (' + S + ')')
def f(R, m, ctx): return R.ours[1][3] == m[1] and R.ours[0][2].legal_moves.count() > 1
@rule('Stockfish goes on ' + LINE)
def f(R, m, ctx): return T.on_line(R, m[1], R.after)
@rule('The next best move, (' + S + '), (?:is ([\\d.]+) pawns worse|runs into a forced mate)')
def f(R, m, ctx): return R.alts and R.alts[0] == m[1] and (abs((ev(R) - ev(R, 1)) / 100 - float(m[2])) <= 0.051 if m[2] else ev(R, 1) <= -9000)
def recs(d, e):
    """one record per other move of Stockfish's list: the better line, that move with its reply line, the last move"""
    me = d['side'] == 'w'; v = lambda l: (9999 if (l['mate'] > 0) == me else -9999) if l.get('mate') is not None else (1 if me else -1) * (l.get('cp') or 0)
    b0 = chess.Board(e['P0']); ours = T.Rec.play(b0, e['ours'], 60); pv = e['lines'][0].get('pv') or []
    full = pv if pv[:len(e['ours'])] == e['ours'] and len(pv) > len(e['ours']) else e['ours'] + ((e.get('after') or {}).get('pv') or [] if len(e['ours']) == 1 else [])
    others = [l for l in e['lines'][1:] if l.get('pv') and l['pv'][0] != e['ours'][0]]; out = []
    for l in others or [{'pv': [e['ours'][0]], 'cp': 0}]:
        R = T.Rec({'d': {}, 'p': {'fen': e['P0'], 'played': l['pv'][0], 'reply': l['pv'][1:], 'line': full, 'prev': e.get('setup'), 'prev_fen': d.get('puzzle_fen') if e.get('setup') else None,
                                   'eval_before': v(e['lines'][0]), 'eval_after': v(l), 'mate_after': l.get('mate')}})
        R.ours = ours; R.after = T.Rec.play(ours[0][2], (e.get('after') or {}).get('pv') or [], 12); R.vals = [v(x) for x in e['lines'][:1]] + [v(x) for x in others]; R.vals += [-9999] * (2 - len(R.vals)); R.alts = [b0.san(chess.Move.from_uci(x['pv'][0])) for x in others]
        out.append(R)
    return out
def run(path, verbose=8):
    L = json.load(open(path, encoding='utf-8'))['lists']; E = json.load(open(os.path.join(ROOT, 'tools/course_engine.json')))
    n = bad = unk = 0; B = collections.defaultdict(list); U = collections.Counter(); ex = {}; drills = 0
    for d in L['endgame'] + L['middlegame']:
        if not re.match(r'^(kg|mg-kg|ldb|mg-ldb)-', d['id']) or d['id'] not in E: continue
        drills += 1; RS = recs(d, E[d['id']]); own = [t for t in (d.get('reason') or '', 'In my game I played ' + ((d.get('kg') or {}).get('played') or '~') + ' instead.') if t]
        T_ = {'explanation': d.get('explanation') or '', 'title': '', **{k: (d.get('ms_pc_breakdown') or {}).get(k, '') for k in 'MSPC'}, **{'ann ' + k: a.get('note', '') for k, a in (d.get('ann') or {}).items()}}
        for fld, t in T_.items():
            for o in own: t = t.replace(o, ' ')
            t = re.sub(r'The plan of this lesson: .*?(?=Your checks: )', '', t); t = re.sub(r'Structure: .*?(?=(?:Material is|You are) )', '', t)
            for q in [x.strip() for x in re.split(r'(?<=\?)\s+|\.\s+|\.$', re.sub(r'\s+', ' ', t)) if x.strip()]:
                n += 1; r = [T.check(R, q, t) for R in RS]
                if True in r: continue
                if all(x is None for x in r): unk += 1; k = re.sub(S, 'S', q); U[k] += 1; ex.setdefault(k, (d['id'], fld, q))
                else: bad += 1; B[fld.split(' ')[0]].append((d['id'], q, [z[3] for z in RS[0].best][:6]))
    print('drills', drills, 'sentences', n, 'false', bad, 'not recognised', unk)
    if verbose:
        for k, l in B.items(): print('--', k, len(l)); [print('   ', z) for z in l[:verbose]]
        for k, c in U.most_common(verbose * 2): print('  ?', c, ex[k])
    return drills, n, bad, unk
if __name__ == '__main__':
    d, n, bad, unk = run(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'content.json'), int(os.environ.get('SHOW', '8')))
    ok = d >= 400 and not bad and not unk; print('RESULT', 'ok' if ok else 'FAILED'); sys.exit(0 if ok else 1)
