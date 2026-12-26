#!/usr/bin/env python3
"""The moves of the opening courses (9.137.0). Run: python3 tests/course_moves.test.py   (needs: pip install chess)
 1. Every move in every chapter is legal, no reply stands twice at the same place, every chapter has its own id.
 2. One move of your own per position within a course; between two courses only at the choice of the course itself.
 3. Every chapter still holds the moves of its path.
 4. The bridge from an opening line to a middlegame lesson points at a line that exists.
 5. The cards of the openings (data/opening-cards.json) show a position of that course, and every arrow starts on a piece of your own."""
import collections, json, os, re, sys, chess
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); C = json.load(open(os.path.join(R, 'content.json'), encoding='utf-8')); ok = bad = 0
def eq(n, a, b):
    global ok, bad
    if a == b: ok += 1; print('ok  ', n)
    else: bad += 1; print('FAIL', n, '\n     got ', str(a)[:1200], '\n     want', str(b)[:300])
key = lambda b: ' '.join(b.fen().split(' ')[:4]); own = collections.defaultdict(lambda: collections.defaultdict(set)); wrong = []; at = collections.defaultdict(set)
T = C['trees']
def walk(t, L, b, p):
    seen = set()
    for n in L:
        k = n['m'].rstrip('+#')
        if k in seen: wrong.append((t['id'], p, k, 'twice'))
        seen.add(k)
        try: m = b.parse_san(n['m'])
        except ValueError: wrong.append((t['id'], p, n['m'], 'not legal')); continue
        if b.turn == (t['side'] == 'w') and 'Model' not in t['group']: own[(t['side'], key(b))][b.san(m).rstrip('+#')].add(t['group'])
        b.push(m); at[t['group']].add(' '.join(b.fen().split(' ')[:3])); walk(t, n.get('c') or [], b, p + [n['m']]); b.pop()
for t in T: walk(t, t['tree'], chess.Board(), [])
eq('every move can be played, no reply stands twice', wrong[:8], []); eq('every chapter has its own id', len({t['id'] for t in T}), len(T))
eq('one move of your own per position in a course', [(k[1], {m: sorted(g) for m, g in v.items()}) for k, v in own.items() if len(v) > 1 and sum(len(g) for g in v.values()) > len(set().union(*v.values()))][:6], [])
lost = []
for t in T:
    p = t['path'].split('{')[0]; L = t['tree']
    for s in [x for x in re.sub(r'\d+\.(\.\.)?', ' ', p).split() if x]:
        n = next((y for y in L if y['m'].rstrip('+#') == s.rstrip('+#')), None)
        if n is None: lost.append((t['id'], t['path'], s)); break
        L = n.get('c') or []
eq('every chapter holds the moves of its path', lost, [])
sys.path.insert(0, os.path.join(R, 'tools')); import bridge_lines as BL; ids = {x[0] for t in T for x in BL.lines(t)}
eq('every bridge leads to a line that exists', [(x['id'], x.get('line')) for x in C['lists'].get('bridge') or [] if x.get('line') not in ids], [])
f = os.path.join(R, 'data', 'opening-cards.json')
if os.path.exists(f):
    K = json.load(open(f, encoding='utf-8'))['cards']; G = {t['group'] for t in T if 'Model' not in t['group']}
    eq('a card for every course', sorted(G - {c['group'] for c in K}), []); eq('the card shows a position of that course', [c['group'] for c in K if ' '.join(c['fen'].split(' ')[:3]) not in at[c['group']]], [])
    eq('every arrow starts on a piece of your own', [(c['group'], a) for c in K for a in c['ann'] if 'f' in a and (chess.Board(c['fen']).piece_at(chess.parse_square(a['f'])) is None or chess.Board(c['fen']).piece_at(chess.parse_square(a['f'])).color != (c['side'] == 'w'))], [])
    eq('short enough to read on a phone', [c['group'] for c in K if len(c['idea']) > 110 or len(c['pieces']) != 4 or any(len(x) > 80 for x in c['pieces']) or len(c['mid']) > 170 or len(c['ask']) > 100], [])
print('%d passed, %d failed' % (ok, bad)); sys.exit(1 if bad else 0)
