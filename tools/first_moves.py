#!/usr/bin/env python3
"""Every other first move (9.137.0, asked by Kyenzo on 26 Dec 2026: the replies he really meets, and every set-up as much alike as possible): one chapter for Black in the Semi-Slav group
against 1.e3, 1.g3, 1.f4, 1.b3, 1.d3, 1.Nc3, 1.b4 and the rest. The answer is always ...c6 and ...d5. Where that gives a position the course already has, the line stops and says so.
The replies come from his own games and those of his friend, the moves from Stockfish. Run after tools/gap_lines.py apply:
python3 tools/first_moves.py --games <folder>,<folder>   (needs python-chess and Stockfish)"""
import argparse, collections, glob, json, os, sys, chess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'tools'))
import small_course as S, small_course_apply as A, gap_lines as G
FIRST = ['e3', 'g3', 'f4', 'b3', 'd3', 'Nc3', 'b4', 'c3', 'a3', 'h3', 'g4']; SET = 'c6 d5 Nf6 Bf5 e6 Nbd7 Bd6 Be7 O-O'.split(); ID = 'semislav-first-moves'
def main():
    p = argparse.ArgumentParser(); p.add_argument('--games', required=True); p.add_argument('--sf', default='/usr/games/stockfish'); p.add_argument('--depth', type=int, default=18); a = p.parse_args()
    C = json.load(open(A.CONTENT, encoding='utf-8'))
    for t in C['trees']:      # the gap tool had no chapter for them and hung them on the first one of the side
        if t['group'] in ('Caro-Kann', 'Semi-Slav') and len(t['tree']) > 1: t['tree'] = [n for n in t['tree'] if n['m'] == t['path'].split('.')[1].split(' ')[0]]
    C['trees'] = [t for t in C['trees'] if t['id'] != ID]; open(A.CONTENT, 'w', encoding='utf-8').write(json.dumps(C, ensure_ascii=False, indent=1) + '\n')
    REP, OPP, AT = G.repertoire(); N = collections.defaultdict(collections.Counter)
    for src in a.games.split(','):
        for f in glob.glob(os.path.join(src, 'games-*.json')):
            for g in json.load(open(f, encoding='utf-8')):
                b = chess.Board()
                for s in G.sans(g['pgn'])[:15]:
                    try: m = b.parse_san(s)
                    except ValueError: break
                    if b.turn: N[G.key(b)][b.san(m).rstrip('+#')] += 1
                    b.push(m)
    co = S.Coach(a.sf, a.depth); stat = collections.Counter()
    def answer(b, spent):
        k = ('b', G.key(b))
        if k in REP: return sorted(REP[k])[0], None, True, 0
        L = dict(co.look(b)); best = max(L.values()); val = lambda s: L[s] if s in L else co.cp(b, s); go = None
        for m in b.legal_moves:
            s = b.san(m).rstrip('+#'); b.push(m); known = ('b', G.key(b)) in OPP; b.pop()
            if known:
                v = val(s)
                if best - v <= 45 and (go is None or v > go[1]): go = (s, v)
        if go: return go[0], go[1], True, best - go[1]
        legal = {b.san(m).rstrip('+#') for m in b.legal_moves}
        for s in SET:
            if s not in legal or s in ('Bd6', 'Be7') and b.piece_at(chess.F8) is None: continue
            v = val(s)
            if best - v <= min(45, 120 - spent): return s, v, False, best - v
        s = max(L, key=L.get); return s, L[s], False, 0
    def replies(b, no):
        c = N.get(G.key(b)) or {}; n = sum(c.values()); cap = {1: 3, 2: 2, 3: 1, 4: 1}.get(no, 1); R = [s for s, k in c.most_common(cap) if k >= 3 and k / n >= .14] if n >= 6 else []
        return R or [co.look(b, 1)[0][0]]
    def grow(b, no, spent):
        out = []
        for s in replies(b, no):
            m = b.parse_san(s); took = m.to_square if b.is_capture(m) else None; q = {'m': b.san(m)}; b.push(m); w, v, known, loss = answer(b, spent); x = b.parse_san(w); F = S and A.N.facts(b, x, took == x.to_square); y = {'m': b.san(x)}; b.push(x); T = list(F); stat['own'] += 1
            deep = not known and no < 4 and not b.is_game_over()
            if known: T.append('Now you are in a position you already know, by another move order.'); stat['known'] += 1
            elif not deep: T.append(A.says(v, 'b'))
            T = [z for z in T if z]
            if T: y['n'] = [' '.join(T)]
            if deep: y['c'] = grow(b, no + 1, spent + max(0, loss))
            b.pop(); b.pop(); q['l'] = min(5, 1 + no); q['c'] = [y]; out.append(q)
        return out
    tree = []
    for s in FIRST:
        b = chess.Board(); b.push_san(s); q = {'m': s, 'l': 2 if s in ('e3', 'g3', 'f4', 'b3') else 3 if s in ('d3', 'Nc3', 'b4') else 4}
        L = dict(co.look(b)); best = max(L.values()); v = L['c6'] if 'c6' in L else co.cp(b, 'c6'); b.push_san('c6'); y = {'m': 'c6'}
        if s == 'e3': y['n'] = ['Whatever they start with: ...c6 and ...d5. The same centre as always, so you never have to think here.']
        elif s == 'g4': y['n'] = ['The same answer. After ...d5 the pawn on g4 is a target.']
        y['c'] = grow(b, 1, max(0, best - v)); q['c'] = [y]; tree.append(q); print(s, 'c6 costs', best - v, 'lines', A.count([q]), flush=True)
    co.e.quit(); A.raise_levels(tree)
    t = {'id': ID, 'title': 'Every other first move (1.e3, 1.g3, 1.f4, 1.b3 …)', 'group': 'Semi-Slav', 'side': 'b', 'path': '1.{' + ', '.join(FIRST) + '}', 'levels': [{'k': 1, 'rt': 0, 'stop': 4}] + [{'k': k, 'rt': 2} for k in (2, 3, 4, 5)], 'tree': tree}
    i = max(i for i, x in enumerate(C['trees']) if x['group'] == 'Semi-Slav') + 1; C['trees'].insert(i, t); open(A.CONTENT, 'w', encoding='utf-8').write(json.dumps(C, ensure_ascii=False, indent=1) + '\n'); print(A.count(tree), 'lines,', dict(stat))
if __name__ == '__main__': main()
