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
            # the one answer of the London: said every time, because it is the same every time (the board is asked whether it is true: his bishop on d6, my rook still behind the h-pawn)
            if cid == 'london' and q['m'] == 'Bd6' and x['m'] == 'Bg3' and b.piece_at(chess.H1) == chess.Piece(4, True) and b.piece_at(chess.H2) == chess.Piece(1, True):
                T.append('When the bishop comes to d6, always go back to g3. If they take, take with the h-pawn: your rook then looks down the open h-file.')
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

# ---------------------------------------------------------------- the small courses -> chapters
INFO = {
 'london': dict(name='London System', intro='A small course for who wants one set-up with White: 1.d4 and 2.Bf4, then e3, Nf3, c3, Nbd2 and Bd3. The bishop comes out first, and most games get the same plan: a knight on e5 and the kingside.',
   lead='The set-up is the same in almost every game: bishop to f4, pawns on e3 and c3, knights on f3 and d2, the other bishop on d3, and castle.'),
 'bird': dict(name="Bird's Opening", intro='A small course for who likes to surprise: 1.f4. The pawn on f4 watches e5, the bishop goes to b2, and your knight wants the square e5. Rare below 1800, so you know the positions better than he does.',
   lead='The set-up is the same in almost every game: knight to f3, pawn to e3, pawn to b3 and the bishop to b2, and castle. All of them look at the square e5.'),
 'dutch': dict(name='Dutch Defence', intro='A small course against 1.d4 for who wants to attack with Black: 1...f5, then ...Nf6, ...g6, ...Bg7, castle and ...d6. The move you play for is ...e5.',
   lead='The set-up is the same in almost every game: knight to f6, pawn to g6, bishop to g7, castle, pawn to d6. Then you play for ...e5.'),
}
MOST = 22     # lines in one chapter
def slug(t): return re.sub(r'[^a-z0-9]+', '-', t.lower().replace('+', '').replace('#', '')).strip('-')
def split(path, L):
    """[(moves up to the choice, the replies that belong to this chapter)]: a big reply gets a chapter of its own, the rest stays together"""
    if count(L) <= MOST or len(path) > 14: return [(path, L)]
    big = [n for n in L if count([n]) >= 7]
    if not big: return [(path, L)]
    R = []; small = [n for n in L if n not in big]
    for n in big:
        a = n['c'][0]; R += split(path + [n['m'], a['m']], kids(a)) if kids(a) else [(path, [n])]
    return R + ([(path, small)] if small else [])
def chapter(cid, side, name, root, path, nodes, all_here):
    """a tree of content.json: the moves up to the choice (with their notes), and behind them only the replies of this chapter"""
    def cut(L, i):
        if i == len(path): return nodes
        n = next(x for x in L if x['m'] == path[i]); q = {k: v for k, v in n.items() if k not in ('c', '_p')}; q['c'] = cut(kids(n), i + 1); return [q]
    tree = json.loads(json.dumps(cut(root, 0))); own = num(path); low = min(n.get('l', 2) for n in nodes); me = 0 if side == 'w' else 1
    title = own + ('' if all_here else ' (' + ', '.join(('...' if len(path) % 2 else '') + n['m'] for n in nodes) + ')')
    for i, L in enumerate([0]):
        x = tree
        for k in range(len(path)): x[0]['l'] = min(x[0].get('l', 2), low); x = kids(x[0])
    raise_levels(tree); lv = 9 if side == 'w' else 10; stop = max(len(path) + 4, lv); stop += (stop % 2 == 0) if side == 'w' else (stop % 2 == 1)
    return {'id': (cid + '-' + slug(' '.join(path[1 if side == 'w' else 2:])))[:44].strip('-') + ('' if all_here else '-other'), 'title': title, 'group': name, 'side': side,
            'path': own + ('' if all_here else ' {' + ', '.join(n['m'] for n in nodes) + '}'), 'levels': [{'k': 1, 'rt': 0, 'stop': stop}] + [{'k': k, 'rt': 2} for k in (2, 3, 4, 5)], 'tree': tree}
def apply(a):
    D = json.load(open(S.OUT)); C = json.load(open(CONTENT, encoding='utf-8')); G = C['lists']['groups']; rep = ['# The small courses', '']
    for cid, I in INFO.items():
        if cid not in D['courses']: continue
        Z = S.COURSES[cid]; side = Z['side']; root = json.loads(json.dumps(D['courses'][cid])); b = chess.Board(); L = root; path = []
        while path != Z['start']: n = L[0]; path.append(n['m']); b.push_san(n['m']); L, last = n['c'], n
        first = [True]
        def lead(n, ply, m, I=I): return I['lead'] if not n.get('bad') and ply <= 3 else ''
        last['c'] = grown(L, b, side, cid, 0, lead, tuple(path)); P = split(path, last['c']); T = []
        for q, nodes in P:
            here = root
            for s in q: here = kids(next(x for x in here if x['m'] == s))
            T.append(chapter(cid, side, I['name'], root, q, nodes, len(nodes) == len(here)))
        seen = set()
        for t in T:
            while t['id'] in seen: t['id'] += '-2'
            seen.add(t['id'])
        C['trees'] = [t for t in C['trees'] if t['group'] != I['name']] + T; G[:] = [g for g in G if g['name'] != I['name']]
        at = next((i for i, g in enumerate(G) if 'Model' in g['name']), len(G)); G.insert(at, {'name': I['name'], 'side': side, 'intro': I['intro']})
        rep += ['## %s: %d chapters, %d lines' % (I['name'], len(T), sum(count(t['tree']) for t in T))] + ['- %s: %d lines' % (t['title'], count(t['tree'])) for t in T] + ['']
    open(CONTENT, 'w', encoding='utf-8').write(json.dumps(C, ensure_ascii=False, indent=1) + '\n'); open(os.path.join(ROOT, 'tools', 'small_courses.md'), 'w', encoding='utf-8').write('\n'.join(rep) + '\n'); print('\n'.join(rep))
# ---------------------------------------------------------------- the weaker moves -> the better ones
def stronger(a):
    R = json.load(open(os.path.join(ROOT, 'tools', 'stronger.json'))); C = json.load(open(CONTENT, encoding='utf-8')); T = {t['id']: t for t in C['trees']}; rep = ['# Weaker moves replaced by the better one', '', 'Centipawns for the student at depth 22, the move of the course and the better one.', '', '| Chapter | After | Was | Now |', '|---|---|---|---|']; n = kept = 0
    def at(t, path):
        L = t['tree']; x = None
        for s in path:
            x = next((y for y in L if y['m'].rstrip('+#') == s.rstrip('+#')), None)
            if x is None: return None, L
            L = kids(x)
        return x, L
    def clean(L): raise_levels(L); return L
    done = {}      # the same position in another chapter gets the same better move
    for r in R['moves']:
        t = T.get(r['tree'])
        if not t or 'c' not in r: kept += 1; continue
        b = chess.Board(); [b.push_san(s) for s in r['path'][:-1]]; p, L = at(t, r['path'][:-1]); old = next((y for y in L if y['m'].rstrip('+#') == r['path'][-1].rstrip('+#')), None)
        if old is None: continue
        m = b.parse_san(r['best']); took = m.to_square if b.is_capture(m) else None; san = b.san(m); ply = b.ply(); prev = b.peek(); F = N.facts(b, m, False); b.push(m); x = {'m': san}; txt = F[:]
        if old.get('l'): x['l'] = old['l']
        same = next((y for y in L if y['m'].rstrip('+#') == san.rstrip('+#')), None)
        if not r['c'] or r['cp'] >= 150: txt.append(says(r['cp'], t['side']))
        if txt: x['n'] = [' '.join(z for z in txt if z)]
        if r['c']: x['c'] = clean(grown(r['c'], b, t['side'], '', 0))
        if same is not None: L.remove(old)
        else: L[L.index(old)] = x
        rep.append('| %s | %s | %s (%+d) | **%s** (%+d) |' % (t['title'], num(r['path'][:-1]), lab(ply, r['path'][-1]), r['now'], lab(ply, san), r['cp'])); n += 1
    for r in R['stubs']:
        t = T.get(r['tree']); x, L = at(t, r['path']) if t else (None, None)
        if x is None: continue
        b = chess.Board(); [b.push_san(s) for s in r['path']]; have = {y['m'].rstrip('+#') for y in kids(x)}; x['c'] = kids(x) + clean([y for y in grown(r['c'], b, t['side'], '', 0) if y['m'].rstrip('+#') not in have])
    rep.insert(3, '%d moves replaced, %d stay (fine at a deeper look, or still winning).' % (n, kept)); open(CONTENT, 'w', encoding='utf-8').write(json.dumps(C, ensure_ascii=False, indent=1) + '\n'); open(os.path.join(ROOT, 'tools', 'stronger.md'), 'w', encoding='utf-8').write('\n'.join(rep) + '\n'); print(rep[3])
# ---------------------------------------------------------------- replies he really met -> the chapter they belong to
def gaps(a):
    R = json.load(open(os.path.join(ROOT, 'tools', 'gaps.json'), encoding='utf-8')); C = json.load(open(CONTENT, encoding='utf-8')); T = {t['id']: t for t in C['trees']}; n = k = 0; rep = ['# Replies he really met, now with an answer', '', '| Games | Chapter | Reply | Answer |', '|---|---|---|---|']
    for r in R:
        t = T.get(r['tree']); L = t['tree'] if t else None; b = chess.Board(); ok = bool(t); low = 2
        for s in r['path'][:-1]:
            x = next((y for y in L if y['m'].rstrip('+#') == s.rstrip('+#')), None) if ok else None
            if x is None: ok = False; break
            low = max(low, x.get('l', 2)); b.push_san(s); L = x.setdefault('c', [])
        if not ok or any(y['m'].rstrip('+#') == r['path'][-1].rstrip('+#') for y in L): continue
        m = b.parse_san(r['path'][-1]); took = m.to_square if b.is_capture(m) else None; q = {'m': b.san(m)}; ply = b.ply(); b.push(m); v = b.parse_san(r['a']); F = N.facts(b, v, took == v.to_square); x = {'m': b.san(v)}; b.push(v); txt = F[:]
        if r.get('to'): txt.append('Now you are in a position you already know, by another move order.'); k += 1
        elif not r.get('c'): txt.append(says(r.get('e'), t['side']))
        txt = [z for z in txt if z]
        if txt: x['n'] = [' '.join(txt)]
        if r.get('c'): x['c'] = grown(r['c'], b, t['side'], '', 0)
        q['l'] = min(5, max(low, 2 if r['n'] >= 25 else 3 if r['n'] >= 10 else 4)); q['c'] = [x]; raise_levels([q]); L.append(q); n += 1; rep.append('| %d | %s | %s | %s |' % (r['n'], t['title'], num(r['path']), lab(ply + 1, x['m'])))
    rep.insert(2, '%d replies, %d of them by another move order.' % (n, k)); rep.insert(3, ''); open(CONTENT, 'w', encoding='utf-8').write(json.dumps(C, ensure_ascii=False, indent=1) + '\n'); open(os.path.join(ROOT, 'tools', 'gaps.md'), 'w', encoding='utf-8').write('\n'.join(rep) + '\n'); print(rep[2])
