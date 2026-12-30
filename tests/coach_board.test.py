#!/usr/bin/env python3
"""9.138.0: the truth check of "What is this position about?" (SpecificsEngine in app.html: step S of the review, and the coach without AI). Every sentence it writes about real positions is
checked on the board with python-chess, by rules that share no code with the app. A sentence that no rule recognises counts as an error: a new sentence needs a rule here.
python3 tests/coach_board.test.py [positions.json]   (needs python-chess, node, npm install in tests/)"""
import json, os, re, subprocess, sys, tempfile, collections, chess
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = {1: 1, 2: 3, 3: 3, 4: 5, 5: 9, 6: 0}; NAME = {1: 'pawn', 2: 'knight', 3: 'bishop', 4: 'rook', 5: 'queen', 6: 'king'}; TYPE = {v: k for k, v in NAME.items()}
C = r'(White|Black)'; Q = r'([a-h][1-8])'; P = r'(pawn|knight|bishop|rook|queen)'; sq = chess.parse_square; col = lambda w: w == 'White'; F = chess.square_file; K = chess.square_rank
rel = lambda c, s: K(s) + 1 if c else 8 - K(s)
class B:
    def __init__(x, fen, side): x.b = chess.Board(fen); x.me = side == 'w'
    def at(x, c, t, s): p = x.b.piece_at(sq(s)); return bool(p) and p.color == c and p.piece_type == TYPE[t]
    def pawns(x, c): return list(x.b.pieces(1, c))
    def on(x, c, f): return [s for s in x.pawns(c) if F(s) == f]
    def ahead(x, c, s): return K(s) > 0 if False else None
    def chase(x, c, s): return [q for q in x.pawns(c) if abs(F(q) - F(s)) == 1 and (K(q) < K(s) if c else K(q) > K(s))]   # pawns of c that could still attack s
    def held(x, c, s): return bool(x.b.attackers(c, s) & x.b.pieces(1, c))
    def heavy(x, c): return len(x.b.pieces(4, c)) + len(x.b.pieces(5, c))
RULES = []
def rule(rx): return lambda f: (RULES.append((re.compile(rx + '$'), f)), f)[1]
@rule(r'The ([a-h])-file is open: no pawn of either side stands on it\. (.+)')
def f(x, m): i = ord(m[1]) - 97; return not x.on(True, i) and not x.on(False, i) and uses(x, m[2], i)
@rule(r'The ([a-h])-file is half-open for ' + C + r' \(no ' + C + r' pawn, but a ' + C + r' pawn\)\. (.+)')
def f(x, m): i = ord(m[1]) - 97; c = col(m[2]); return m[3] == m[2] and m[4] != m[2] and not x.on(c, i) and bool(x.on(not c, i)) and uses(x, m[5], i)
def uses(x, t, i):
    h = [s for c in (True, False) for k in (4, 5) for s in x.b.pieces(k, c) if F(s) == i]
    if t == 'No rook or queen stands on it yet.': return not h
    m = re.fullmatch(r'The ' + C + r' (rook|queen) on ' + Q + r' uses it already\.', t); return bool(m) and x.at(col(m[1]), m[2], m[3]) and sq(m[3]) in h
@rule(r'The ' + C + r' pawn on ' + Q + r' is isolated: no pawn of its own stands on the files next to it, so a piece has to defend it\.')
def f(x, m): c, s = col(m[1]), sq(m[2]); return x.at(c, 'pawn', m[2]) and not any(abs(F(q) - F(s)) == 1 for q in x.pawns(c))
@rule(r'The ' + C + r' pawn on ' + Q + r' is an isolated queen’s pawn: it gives activity and an attack, but ' + Q + r' is the blockade square and the pawn itself is a long-term target\.')
def f(x, m): c, s = col(m[1]), sq(m[2]); return x.at(c, 'pawn', m[2]) and F(s) == 3 and not any(abs(F(q) - 3) == 1 for q in x.pawns(c)) and sq(m[3]) == s + (8 if c else -8)
@rule(r'The ' + C + r' chain runs from ' + Q + r' \(base\) to ' + Q + r' \(head\): .+')
def f(x, m):
    c, a, h = col(m[1]), sq(m[2]), sq(m[3]); d = 1 if c else -1; seen = {a}; todo = [a]
    while todo:
        s = todo.pop()
        for q in x.pawns(c):
            if abs(F(q) - F(s)) == 1 and K(q) - K(s) == d and q not in seen: seen.add(q); todo.append(q)
    return x.at(c, 'pawn', m[2]) and x.at(c, 'pawn', m[3]) and h in seen and h != a and x.b.piece_type_at(h + 8 * d) == 1 and x.b.color_at(h + 8 * d) != c
@rule(r'Your worst piece is the ' + P + r' on ' + Q + r', (still at home|stuck on the rim|with very few useful moves): improving the worst piece is the plan when nothing is forced\.')
def f(x, m):
    s = sq(m[2]); n = x.b.copy(stack=False); n.turn = x.me; n.ep_square = None; mv = [y for y in n.pseudo_legal_moves if y.from_square == s]
    return x.at(x.me, m[1], m[2]) and (rel(x.me, s) == 1 and F(s) in {'knight': (1, 6), 'bishop': (2, 5)}.get(m[1], ()) if m[3] == 'still at home' else F(s) in (0, 7) and m[1] == 'knight' if m[3] == 'stuck on the rim' else len(mv) <= 4)
@rule(Q + r' is a weak square in your camp: no pawn of yours can cover it, and an enemy piece(?: \(the (knight|bishop) on it\))? can settle there\.')
def f(x, m): s = sq(m[1]); p = x.b.piece_at(s); return not x.chase(x.me, s) and x.held(not x.me, s) and 3 <= rel(x.me, s) <= 5 and (p is None if not m[2] else x.at(not x.me, m[2], m[1]))
@rule(Q + r' is an outpost: protected by your pawn, and as the pawns stand now no enemy pawn can chase a piece away from it(?: \(your (knight|bishop) is on it\))?\.')
def f(x, m): s = sq(m[1]); p = x.b.piece_at(s); return x.held(x.me, s) and not x.chase(not x.me, s) and (p is None if not m[2] else x.at(x.me, m[2], m[1]))
@rule(r'The ' + C + r' king on ' + Q + r' (is still in the centre|has walked up the board|sits on an open file|has lost its pawn shield \(no pawn close in front of it on the ((?:[a-h]- and )*[a-h])-file\))\.')
def f(x, m):
    c, s = col(m[1]), sq(m[2])
    if x.b.king(c) != s: return False
    if m[3] == 'is still in the centre': return rel(c, s) == 1 and F(s) in (3, 4) and x.heavy(not c) > 0
    if m[3] == 'has walked up the board': return rel(c, s) > 2
    if m[3] == 'sits on an open file': return not any(abs(F(q) - F(s)) <= 1 for q in x.pawns(True) + x.pawns(False))
    return all(abs(ord(f[0]) - 97 - F(s)) <= 1 and not any(2 <= rel(c, q) <= 4 for q in x.on(c, ord(f[0]) - 97)) for f in m[4].split('- and '))
@rule(r'In the ending the king is a piece: .+')
def f(x, m): return sum(len(x.b.pieces(k, c)) for k in (2, 3, 4, 5) for c in (True, False)) <= 6
@rule(r'The ' + C + r' pawn on ' + Q + r' is passed: no enemy pawn stands in its way, so a piece or the king has to stop it\.')
def f(x, m): c, s = col(m[1]), sq(m[2]); return x.at(c, 'pawn', m[2]) and not any(abs(F(q) - F(s)) <= 1 and (K(q) > K(s) if c else K(q) < K(s)) for q in x.pawns(not c))
@rule(C + r' is ahead by about (\d+) pawns of material: .+')
def f(x, m): d = sum((1 if p.color else -1) * V[p.piece_type] for p in x.b.piece_map().values()); return d == int(m[2]) * (1 if col(m[1]) else -1)
@rule(r'The ' + C + r' pawn on ' + Q + r' is backward: no pawn of its own can support it, and an enemy pawn guards the square in front of it\.')
def f(x, m): c, s = col(m[1]), sq(m[2]); d = 8 if c else -8; return x.at(c, 'pawn', m[2]) and not any(abs(F(q) - F(s)) == 1 and rel(c, q) <= rel(c, s) for q in x.pawns(c)) and x.held(not c, s + d)
@rule(C + r' has the bishop pair: .+')
def f(x, m): return len(x.b.pieces(3, col(m[1]))) == 2 and len(x.b.pieces(3, not col(m[1]))) < 2
@rule(r'The ' + C + r' bishop on ' + Q + r' is bad: (\d) of its own pawns stand on its colour\.')
def f(x, m): c, s = col(m[1]), sq(m[2]); k = (F(s) + K(s)) % 2; return x.at(c, 'bishop', m[2]) and sum((F(q) + K(q)) % 2 == k for q in x.pawns(c)) == int(m[3]) >= 5
@rule(C + r' owns a pawn centre \(d- and e-pawns advanced\): .+')
def f(x, m): c = col(m[1]); a = lambda c: all(any(rel(c, q) >= 4 for q in x.on(c, i)) for i in (3, 4)); return a(c) and not a(not c)
@rule(r'The ' + C + r' pawns are doubled on the ([a-h])-file: .+')
def f(x, m): return len(x.on(col(m[1]), ord(m[2]) - 97)) >= 2
@rule(r'The kings are on opposite wings \(' + Q + r' and ' + Q + r'\): .+')
def f(x, m): w, b = x.b.king(True), x.b.king(False); return (w, b) == (sq(m[1]), sq(m[2])) and (F(w) <= 2 and F(b) >= 5 or F(b) <= 2 and F(w) >= 5)
@rule(r'(Your|Their) (.+) (has|have) no defender\.')
def f(x, m):
    c = x.me if m[1] == 'Your' else not x.me; it = re.findall(P + ' on ' + Q, m[2]); return len(it) >= 1 and len(it) == m[2].count(' on ') and all(x.at(c, t, s) and not [a for a in x.b.attackers(c, sq(s)) if a != sq(s)] for t, s in it)
@rule(C + r' has more space \(more advanced pawns\): .+')
def f(x, m): a = lambda c: sum(max(0, rel(c, q) - 3) for q in x.pawns(c)); return a(col(m[1])) - a(not col(m[1])) >= 4
@rule(r'The ' + C + r' rook on ' + Q + r' stands on the seventh rank(.*)\.')
def f(x, m):
    c, s = col(m[1]), sq(m[2]); en = any(rel(c, q) == 7 for q in x.pawns(not c)); kb = rel(c, x.b.king(not c)) == 8
    return x.at(c, 'rook', m[2]) and rel(c, s) == 7 and m[3] == (': the pawns there are its targets, and it holds the king on the last rank' if en and kb else ': the pawns there are its targets' if en else ': it holds the king on the last rank' if kb else '')
@rule(C + r' is storming: the pawns on ((?:' + Q[1:-1] + r', )*' + Q[1:-1] + r') march at the ' + C + r' king on ' + Q + r'(, and the kings stand on opposite wings, so every tempo counts)?\.')
def f(x, m): c, k = col(m[1]), sq(m[4]); w, b = x.b.king(True), x.b.king(False); return m[3] != m[1] and x.b.king(not c) == k and all(x.at(c, 'pawn', s) and rel(c, sq(s)) >= 4 and (F(sq(s)) >= 5) == (F(k) >= 5) for s in m[2].split(', ')) and (not m[5] or (F(w) <= 2) != (F(b) <= 2))
@rule(r'The ' + C + r' pawns on ' + Q + r' and ' + Q + r' are hanging pawns: .+')
def f(x, m): c, a, b = col(m[1]), sq(m[2]), sq(m[3]); return x.at(c, 'pawn', m[2]) and x.at(c, 'pawn', m[3]) and F(b) - F(a) == 1 and not x.on(c, F(a) - 1) and not x.on(c, F(b) + 1)
@rule(r'A rook ending: .+')
def f(x, m): return all(not x.b.pieces(k, c) for k in (2, 3, 5) for c in (True, False)) and bool(x.b.pieces(4, True) | x.b.pieces(4, False))
@rule(r'A pure king-and-pawn ending \(kings on ' + Q + r' and ' + Q + r'\): .+')
def f(x, m): return (x.b.king(True), x.b.king(False)) == (sq(m[1]), sq(m[2])) and all(not x.b.pieces(k, c) for k in (2, 3, 4, 5) for c in (True, False))
@rule(r'Opposite-coloured bishops: .+')
def f(x, m): a, b = list(x.b.pieces(3, True)), list(x.b.pieces(3, False)); return len(a) == 1 == len(b) and (F(a[0]) + K(a[0])) % 2 != (F(b[0]) + K(b[0])) % 2
@rule(r'This is a Carlsbad structure: ' + C + r' has two pawns against three on the queenside and plays the minority attack \(b[1-8]-b[1-8]\) to create a weakness\.')
def f(x, m): c = col(m[1]); n = lambda c: sum(len(x.on(c, i)) for i in (0, 1, 2)); return n(c) == 2 and n(not c) == 3
# the alarm signals of the coach card (LC61.ALARM): what each of them says, on the board
def alarm(x, i, L):
    me, op = x.me, not x.me; at = [sq(s) for s in L]; val = lambda s: V[x.b.piece_type_at(s)] or 99; w, b = x.b.king(True), x.b.king(False)
    if i == 'loose': return bool(at) and all(x.b.attackers(not x.b.color_at(s), s) and (not x.b.attackers(x.b.color_at(s), s) or min(val(a) for a in x.b.attackers(not x.b.color_at(s), s)) < val(s)) for s in at)
    if i == 'tension': return sum(len([t for t in x.b.attacks(s) if x.b.color_at(t) is (not x.b.color_at(s))]) for s in x.b.piece_map()) >= 2
    if i == 'closed': return sum(x.b.piece_at(s + 8) == chess.Piece(1, False) for s in x.pawns(True) if 2 <= F(s) <= 5) >= 2
    if i == 'outpost': return all(x.b.color_at(s) == op and x.b.piece_type_at(s) in (2, 3) and x.held(op, s) and not x.chase(me, s) for s in at) and bool(at)
    if i == 'king':
        k = x.b.king(me); fs = [f for f in (F(k) - 1, F(k), F(k) + 1) if 0 <= f <= 7]; return at == [k] and bool(x.b.pieces(5, op)) and sum(any(rel(me, q) > rel(me, k) for q in x.on(me, f)) for f in fs) <= len(fs) - 2
    if i == 'passed': return all(x.b.piece_at(s) == chess.Piece(1, op) and rel(op, s) >= 5 and not any(abs(F(q) - F(s)) <= 1 and rel(op, q) > rel(op, s) for q in x.pawns(me)) for s in at) and bool(at)
    if i == 'opposite': return (F(w) <= 2 and F(b) >= 5 or F(b) <= 2 and F(w) >= 5) and bool(x.b.pieces(5, True)) and bool(x.b.pieces(5, False)) and rel(True, w) <= 2 and rel(False, b) <= 2
    return False
def main():
    src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(R, 'tests', 'fixtures', 'coach', 'mistakes.json'); out = tempfile.mktemp('.json')
    subprocess.run(['node', os.path.join(R, 'tests', 'coach_board_run.js'), src, out], check=True); D = json.load(open(out, encoding='utf-8')); n = bad = 0; miss = collections.Counter(); wrong = collections.defaultdict(list)
    for d in D:
        if 'err' in d: bad += 1; wrong['crash'].append((d['fen'], d['err'])); continue
        x = B(d['fen'], d['side'])
        for i, t in d['f']:
            n += 1; hit = [(m, f) for rx, f in RULES for m in [rx.match(t)] if m]
            if not hit: miss[re.sub(r'[a-h][1-8]', 'sq', t)] += 1; bad += 1; continue
            if not any(f(x, m) for m, f in hit): bad += 1; wrong[i].append((d['fen'], d['side'], t))
    na = 0
    for d in D:
        for i, L in d.get('al') or []:
            na += 1
            if not alarm(B(d['fen'], d['side']), i, L or []): bad += 1; wrong['alarm ' + i].append((d['fen'], d['side'], str(L)))
    print('%d alarm signals' % na)
    print('%d positions, %d sentences, %d not true or unknown' % (len(D), n, bad))
    for t, k in miss.most_common(8): print('  no rule (%d): %s' % (k, t[:200]))
    for i, L in wrong.items(): print('  %s: %d' % (i, len(L))); [print('     ', *z) for z in L[:3]]
    b = B('4k3/8/8/3p4/8/8/3P4/4K3 w - - 0 1', 'w'); planted = ['The White pawn on d2 is passed: no enemy pawn stands in its way, so a piece or the king has to stop it.', 'The e-file is open: no pawn of either side stands on it. The White rook on e1 uses it already.', 'Your queen on d1 has no defender.', 'White is ahead by about 2 pawns of material: x']
    caught = sum(not any(f(b, m) for rx, f in RULES for m in [rx.match(t)] if m) for t in planted); print('%d of %d planted mistakes caught' % (caught, len(planted)))
    raise SystemExit(1 if bad or caught < len(planted) else 0)
if __name__ == '__main__': main()
