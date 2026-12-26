"""The writing half of tools/small_course.py and tools/stronger.py: turns the trees made on GitHub into chapters and lines in content.json, with notes from the board."""
import json, os, re, sys, chess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'tools')); import notes_clean as N, small_course as S
CONTENT = os.path.join(ROOT, 'content.json')
def kids(n): return n.get('c') or []
def num(p): return ' '.join((str(i // 2 + 1) + '.' if i % 2 == 0 else '') + m for i, m in enumerate(p))
def lab(ply, m): return str(ply // 2 + 1) + ('.' if ply % 2 == 0 else '...') + m
def fix(b, m): return b.san(b.parse_san(m))                 # with the + and the # again
def says(e, side, last=False):
    """what Stockfish finds of it, in words and a number (centipawns for the student)"""
    if e is None: return ''
    if e > 9000: return 'It is a forced mate.'
    me, him = ('White', 'Black') if side == 'w' else ('Black', 'White'); v = e if side == 'w' else -e; k = '(%s%.1f)' % ('+' if v >= 0 else '-', abs(v) / 100)
    return 'Stockfish says: ' + ('you are winning ' if e >= 300 else 'you are clearly better ' if e >= 150 else 'you are a little better ' if e >= 50 else 'equal ' if e > -50 else 'they are slightly better ' if e > -90 else 'they are better ') + k + '.'
def plan(b, side, cid):
    """one plan at the end of a line, only when the board really allows it"""
    me = side == 'w'; P = lambda sq, t, c=me: b.piece_at(sq) == chess.Piece(t, c); k = b.king(not me)
    pawns_hit = lambda sq: any(b.piece_type_at(x) == 1 for x in b.attackers(not me, sq))
    if cid in ('london', 'bird') and not b.piece_at(chess.E5) and any(b.piece_type_at(x) == 2 for x in b.attackers(me, chess.E5)) and not pawns_hit(chess.E5):
        if k in (chess.G8, chess.H8) and P(chess.D3, 3): return 'Your plan: a knight on e5. Together with the bishop on d3 it looks at his king, and the queen can join on the kingside.'
        if cid == 'bird' and k in (chess.G8, chess.H8) and P(chess.F1, 4) and P(chess.F4, 1): return 'Your plan: a knight on e5, and then the rook over the third rank to the kingside.'
        return 'Your plan: a knight on e5. The pawn on ' + ('d4' if P(chess.D4, 1) else 'f4') + ' supports it, and it is hard to chase away.'
    if cid == 'london' and P(chess.E3, 1) and not b.piece_at(chess.E4) and len(b.attackers(me, chess.E4)) >= len(b.attackers(not me, chess.E4)): return 'Your plan: finish your development, and then the pawn to e4. It opens the centre while your pieces stand ready.'
    if cid == 'dutch':
        if P(chess.E7, 1) and P(chess.D6, 1) and not b.piece_at(chess.E5) and not b.piece_at(chess.E6): return 'Your plan: the pawn from e7 to e5. In this set-up that is the move you play for.'
        if P(chess.E5, 1) and P(chess.F5, 1) and k in (chess.G1, chess.H1): return 'Your plan: push the f-pawn and bring your pieces to his king.'
    return ''
def grown(L, b, side, cid, out_ply, lead=None, path=()):
    """nodes of the builder -> nodes of content.json, with notes on the student's moves"""
    R = []; me = side == 'w'
    for n in L:
        m = b.parse_san(n['m']); q = {'m': b.san(m)}; took = m.to_square if b.is_capture(m) else None; ply = b.ply(); b.push(m)
        for a in kids(n)[:1]:
            v = b.parse_san(a['m']); F = N.facts(b, v, took == v.to_square); x = {'m': b.san(v)}; T = []
            if n.get('bad'): T.append('%s is a mistake, but %d in 100 players play it here.' % (lab(ply, q['m']), round(n['p'])))
            elif lead: T.append(lead(n, ply, q['m']))
            b.push(v); T += F
            if n.get('bad') or not kids(a) or a.get('e', 0) >= 150: T.append(says(a.get('e'), side))
            if not kids(a) and a.get('e', 0) < 300: T.append(plan(b, side, cid))
            T = [t for t in T if t]
            if T: x['n'] = [' '.join(T)]
            c = grown(kids(a), b, side, cid, out_ply, None, path + (q['m'], x['m'])) if kids(a) else []
            if c: x['c'] = c
            q['c'] = [x]; b.pop()
        b.pop(); r = n.get('r')
        q['l'] = 2 if r is None else 2 if r >= 3 else 3 if r >= .9 else 4 if r >= .3 else 5
        if n.get('bad'): q['l'] = min(q['l'], 3)
        q['_p'] = n.get('p') or 0; R.append(q)
    return R
def raise_levels(L, low=0):
    for n in L:
        if 'l' in n:
            n['l'] = max(low, n['l'])
            if n['l'] == low: n.pop('l')
        n.pop('_p', None); raise_levels(kids(n), n.get('l', low))
def count(L): return sum(count(kids(n)) if kids(n) else 1 for n in L)
def show(a):
    D = json.load(open(S.OUT))
    for cid, L in D['courses'].items():
        print('##', cid, count(L))
        def w(L, p, d):
            for n in L:
                if d < int(os.environ.get('D', 7)): print('  ' * d + n['m'], n.get('p', ''), n.get('e', ''), n.get('why', ''), 'BAD' if n.get('bad') else '', count(kids(n)) if kids(n) else ''); w(kids(n), p + [n['m']], d + 1)
        w(L, [], 0)
