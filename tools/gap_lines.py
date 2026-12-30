#!/usr/bin/env python3
"""Gap lines (9.137.0, asked by Kyenzo on 26 Dec 2026: "haal de games ... en herwerk alle cursussen ermee"): replies of the opponent that really came on the board in his own games and
in those of his friend Mathijs, and that no chapter of the four big courses answered.
  find   reads the games, keeps every reply that came 4 times or more in the first 20 half-moves  -> tools/gap_candidates.json (with what he answered himself)
  build  on GitHub ("Gap lines"): another move order of a position the course already has (one move is enough), or a short line of its own (tools/small_course.py) -> tools/gaps.json
  apply  puts them in content.json, in the chapter the reply belongs to -> tools/gaps.md"""
import argparse, collections, glob, json, os, re, sys, chess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'tools')); CONTENT = os.path.join(ROOT, 'content.json'); CAND = os.path.join(ROOT, 'tools', 'gap_candidates.json'); OUT = os.path.join(ROOT, 'tools', 'gaps.json')
BIG = ['Colle-Koltanowski', 'Vienna & 1.e4', 'Caro-Kann', 'Semi-Slav']
def kids(n): return n.get('c') or []
def key(b): return ' '.join(b.fen().split(' ')[:4])
def sans(p): return re.findall(r'O-O-O[+#]?|O-O[+#]?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?', re.sub(r'\{[^}]*\}|\([^)]*\)', '', p.split('\n\n', 1)[-1]))
def repertoire():
    """(side, position) -> what the student plays there; what the opponent may play there; the chapter (the one with the most lines behind it)"""
    REP, OPP, AT = {}, {}, {}
    for t in json.load(open(CONTENT, encoding='utf-8'))['trees']:
        if t['group'] not in BIG: continue
        me = t['side'] == 'w'
        def w(L, b, p):
            k = (t['side'], key(b))
            if L and b.turn != me:
                OPP.setdefault(k, set()).update(b.san(b.parse_san(n['m'])).rstrip('+#') for n in L)
                if k not in AT or len(L) > AT[k][2]: AT[k] = (t['id'], p, len(L))
            for n in L:
                m = b.parse_san(n['m'])
                if b.turn == me: REP.setdefault(k, set()).add(b.san(m).rstrip('+#'))
                b.push(m); w(kids(n), b, p + [n['m']]); b.pop()
        w(t['tree'], chess.Board(), [])
    return REP, OPP, AT
def find(a):
    REP, OPP, AT = repertoire(); N = collections.Counter(); H = collections.defaultdict(collections.Counter)
    for src in a.games.split(','):
        for f in glob.glob(os.path.join(src, 'games-*.json')):
            for g in json.load(open(f, encoding='utf-8')):
                me = g['color'] == 'w'; b = chess.Board(); hit = None
                for s in sans(g['pgn'])[:26]:
                    try: m = b.parse_san(s)
                    except ValueError: break
                    x = b.san(m).rstrip('+#'); k = (g['color'], key(b))
                    if b.turn == me: H[k][x] += 1
                    elif hit is None and b.ply() < 20 and k in OPP and x not in OPP[k]: hit = (k, x); N[hit] += 1
                    b.push(m)
    R = []
    for (k, x), n in N.most_common():
        if n < 4: break
        t, p, _ = AT[k]; b = chess.Board(); [b.push_san(s) for s in p]; m = b.parse_san(x); path = p + [b.san(m)]; b.push(m); own = {}
        for ply in range(3):      # what he answered himself, and the moves after it
            h = H.get((k[0], key(b)))
            if not h: break
            own[key(b)] = dict(h.most_common(4)); break
        R.append({'tree': t, 'path': path, 'n': n, 'his': own})
    json.dump(R, open(CAND, 'w', encoding='utf-8'), separators=(',', ':')); print(len(R), 'replies without an answer,', sum(r['n'] for r in R), 'games')
def build(a):
    import small_course as S
    REP, OPP, AT = repertoire(); co = S.Coach(a.sf, a.depth); ex = S.Explorer(os.environ.get('LICHESS_TOKEN') or ''); R = []
    for i, x in enumerate(json.load(open(CAND, encoding='utf-8'))):
        b = chess.Board(); [b.push_san(s) for s in x['path']]; side = 'w' if b.turn else 'b'; k = (side, key(b)); row = {'tree': x['tree'], 'path': x['path'], 'n': x['n']}
        if k in REP: mv = sorted(REP[k])[0]; row.update(a=mv, to=1)      # the same position by another move order: the course has an answer
        else:
            L = dict(co.look(b)); best = max(L.values()); go = None
            for m in b.legal_moves:
                s = b.san(m).rstrip('+#'); b.push(m); kk = (side, key(b)); b.pop()
                if kk in OPP:
                    v = L[s] if s in L else co.cp(b, s)
                    if best - v <= 30 and (go is None or v > go[1]): go = (s, v)
            if go: row.update(a=go[0], to=1, e=go[1])
            else:
                C = {'id': '', 'side': side, 'start': x['path'], 'setup': [], 'force': {}}; H = {q: h for q, h in x['his'].items()}; a_, v, why, loss = S.own(b, x['path'], C, co, H); row.update(a=a_, e=v, why=why); b.push_san(a_)
                if not b.is_game_over() and v < 500: row['c'] = S.grow(b, x['path'] + [a_], 5, .01, C, co, ex, H, {'own': 0})
        R.append(row)
        if i % 10 == 0: print(i, x['path'][-3:], row.get('a'), 'transposes' if row.get('to') else '', flush=True)
    co.e.quit(); json.dump(R, open(OUT, 'w', encoding='utf-8'), separators=(',', ':')); print(len(R), 'answers,', sum('to' in r for r in R), 'by another move order')
def main():
    p = argparse.ArgumentParser(); p.add_argument('do', choices=['find', 'build', 'apply']); p.add_argument('--games', default=''); p.add_argument('--sf', default='/usr/games/stockfish'); p.add_argument('--depth', type=int, default=18); a = p.parse_args()
    if a.do == 'apply': import small_course_apply; small_course_apply.gaps(a)
    else: (find if a.do == 'find' else build)(a)
if __name__ == '__main__': main()
