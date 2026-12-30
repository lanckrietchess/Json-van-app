#!/usr/bin/env python3
"""Freemium openings (9.93.0): per opening course the 3 chapters that sub-2000 players reach most often are free up to Advanced
(Level 4) for everyone; the rest stays as it was (Level 1 free, Level 2 in the intro week, Levels 3-5 Pro). LC124 reads the result.
How popular a chapter is = how often players rated 1000-1800 on Lichess (tools/course_popularity.json, "l") reach the chapter's
start position: the product, move by move along its `path`, of that move's share of the games in the position before it. A move
that is not in the explorer data counts as 0.1 % (so a rare side line never wins on a missing number). Ties keep the course order.
  python3 tools/freemium.py [--write]     prints the choice, --write writes data/freemium.json
  python3 tools/freemium.py --self-test"""
import json, sys, chess

def key(b):
    f = b.fen().split(' ')
    return ' '.join(f[:4])

def share(b, m, pos):
    st = pos.get(key(b), {}).get('l') or {}
    n = st.get('n') or 0; c = (st.get('m') or {}).get(m)
    return (c / n) if (n and c) else 0.001

def reach(path, pos, tree=None, side='w'):
    """the share of sub-2000 games that reach the chapter's path AND then go into the chapter's own replies: along the path every
    move counts with its share; after the path the course side's own moves count as 1 (we choose them) and the opponent's first
    decision counts with the summed share of the replies the chapter teaches (so a catch-all chapter of rare replies ranks low)."""
    body = path.split('{')[0]
    toks = [t.split('.')[-1] for t in body.split()]
    toks = [t for t in toks if t and not t.endswith('.') and not t.rstrip('.').isdigit()]
    b = chess.Board(); p = 1.0
    node = {'c': tree or []}
    me = chess.WHITE if side == 'w' else chess.BLACK
    for m in toks:
        if b.turn != me: p *= share(b, m, pos)   # the course side's own moves count as 1: we choose them
        try: b.push_san(m)
        except Exception: return 0.0
        node = next((k for k in node.get('c', []) if k.get('m') == m), None) or {'c': []}
    for _ in range(12):
        kids = [k for k in node.get('c', []) if k.get('m')]
        if not kids: break
        if b.turn == me:
            k = kids[0]
            try: b.push_san(k['m'])
            except Exception: break
            node = k; continue
        if (pos.get(key(b), {}).get('l') or {}).get('n'): p *= min(1.0, sum(share(b, k['m'], pos) for k in kids))   # a position nobody asked Lichess about (the small courses): the path decides
        break
    return p

# 1.f4 was never asked in the explorer: the share of each answer in the 208 games the course was made from (d5 84, e6 / c5 / d6 50, Nc6 17, Nf6 14, e5 12)
GAMES = {'bird-d5-nf3': .404, 'bird-other': .24, 'bird-nc6-nf3': .082, 'bird-nf6-nf3': .067, 'bird-e5-fxe5': .058}

def choose(content, pop, top=3):
    pos = pop.get('pos', {}); out = {}
    groups = [g['name'] for g in content.get('lists', {}).get('groups', []) if 'model games' not in g['name'].lower()]
    for g in groups:
        rows = [(t['id'], GAMES.get(t['id']) or reach(t.get('path', ''), pos, t.get('tree'), t.get('side', 'w')), i) for i, t in enumerate(content.get('trees', [])) if t.get('group') == g and any(l.get('k', 0) >= 2 for l in t.get('levels', []))]
        if not rows: continue
        rows.sort(key=lambda r: (-r[1], r[2]))
        out[g] = [{'id': r[0], 'reach': round(r[1], 6)} for r in rows[:top]]
    return out

if __name__ == '__main__':
    if '--self-test' in sys.argv:
        pos = {key(chess.Board()): {'l': {'n': 100, 'm': {'e4': 60, 'd4': 40}}}}
        b = chess.Board(); b.push_san('e4'); pos[key(b)] = {'l': {'n': 60, 'm': {'c6': 6, 'e5': 30}}}
        content = {'lists': {'groups': [{'name': 'G'}]}, 'trees': [
            {'id': 'a', 'group': 'G', 'path': '1.e4 c6', 'levels': [{'k': 2}]}, {'id': 'b', 'group': 'G', 'path': '1.e4 e5', 'levels': [{'k': 2}]}, {'id': 'c', 'group': 'G', 'path': '1.d4', 'levels': [{'k': 2}]},
            {'id': 'd', 'group': 'G', 'path': '1.e4 g5', 'levels': [{'k': 2}]}]}
        r = choose(content, {'pos': pos}, 3)
        ids = [x['id'] for x in r['G']]
        assert ids == ['c', 'b', 'a'], ids   # (white course) d4 0.40 > e4 e5 0.30 > e4 c6 0.06 > e4 g5 0.0006
        assert 'H' not in r
        print('self-test ok'); sys.exit(0)
    content = json.load(open('content.json')); pop = json.load(open('tools/course_popularity.json'))
    r = choose(content, pop, 8)   # 9.93.0: 8 ranked per course; the app takes the first 3 it can show (a chapter it hides is skipped)
    for g, v in r.items(): print(g, [(x['id'], x['reach']) for x in v[:3]])
    if '--write' in sys.argv:
        json.dump({'v': 1, 'source': 'Lichess opening explorer, players 1000-1800 (tools/course_popularity.json)', 'max_level': 4, 'top': 3, 'groups': {g: [x['id'] for x in v] for g, v in r.items()}, 'reach': {g: v[:3] for g, v in r.items()}},
                  open('data/freemium.json', 'w'), indent=1)
        print('wrote data/freemium.json')
