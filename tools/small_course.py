#!/usr/bin/env python3
"""Small opening courses from real games (9.136.0, asked by Kyenzo on 26 Dec 2026): the London and Bird's Opening from the games of a friend, the Dutch Defence from
his own. One move of your own per position, the same set-up in every line, and only the replies players under 1800 really play.
  build   (on GitHub, workflow "Small courses") asks the Lichess opening explorer which replies are played and Stockfish which moves are good, and writes tools/small_courses.json
  apply   writes the chapters into content.json (notes from the board: tools/notes_clean.py facts), Report: tools/small_courses.md
Your own move in a position: 1. what the player himself plays most (three games or more, half of the time) when it is at most 35 centipawns worse than the best move,
2. else the next move of the set-up (SETUP, the same order everywhere) when it is at most 25 worse, 3. else Stockfish's move. Never a move that loses more.
A reply that players really play but that is a mistake gets a short line that punishes it."""
import argparse, hashlib, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request, chess, chess.engine
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, 'tools', 'small_courses.json'); GAMES = os.path.join(ROOT, 'tools', 'small_course_games.json'); CACHE = os.path.join(ROOT, 'tools', 'small_courses_cache.json')
COURSES = {
 'london': dict(group='London System', side='w', start=['d4'], first=.022, setup='Bf4 e3 Nf3 c3 Nbd2 Bd3 Bg3 O-O h3 Ne5 Qe2 Rfe1 f4 e4 Qb3 dxc5 Bxd6'.split(), force={'d4 e5': 'dxe5', 'd4 g6': 'Bf4', 'd4 b6': 'Bf4', 'd4 f5': 'Bf4'}, answer={'Bd6': 'Bg3'}, like=30, small=1),
 'bird': dict(group="Bird's Opening", side='w', start=['f4'], first=.03, setup='Nf3 e3 Bb5 b3 Bb2 O-O Bxc6 Ne5 d3 Nbd2 Qe1 Be2 a4'.split(), force={'f4 e5': 'fxe5'}, small=1),
 'dutch': dict(group='Dutch Defence', side='b', start=['d4', 'f5'], first=.03, setup='Nf6 g6 Bg7 O-O d6 Qe8 e5 Nc6 c6 Na6 a5 Ne4'.split(), force={}, like=45, small=1),
}
SHARE = {0: .03, 1: .075, 2: .12, 3: .18, 4: .22, 5: .28}; CAP = {0: 9, 1: 4, 2: 3, 3: 2, 4: 2, 5: 2}      # per reply number of the opponent: least share, most replies
SMALL = {1: .11, 2: .17, 3: .25, 4: .32, 5: .36}; SCAP = {0: 7, 1: 3, 2: 2, 3: 2, 4: 1, 5: 1}      # a small course: only what really comes on the board
def key(b): return ' '.join(b.fen().split(' ')[:4])
class Explorer:
    def __init__(s, token): s.t = token; s.c = json.load(open(CACHE)) if os.path.exists(CACHE) else {}; s.n = 0
    def ask(s, b):
        k = key(b)
        if k in s.c: return s.c[k]
        u = 'https://explorer.lichess.ovh/lichess?' + urllib.parse.urlencode({'variant': 'standard', 'speeds': 'blitz,rapid,classical', 'ratings': '1000,1200,1400,1600,1800', 'fen': b.fen(), 'moves': 14, 'topGames': 0, 'recentGames': 0})
        for i in range(7):
            try:
                r = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'Authorization': 'Bearer ' + s.t, 'User-Agent': 'lanckrietchess.com course tool'}), timeout=30)); break
            except urllib.error.HTTPError as e:
                if e.code in (401, 403): raise
                time.sleep(65 if e.code == 429 else 3 + 4 * i)
            except Exception: time.sleep(3 + 4 * i)
        else: return []
        s.c[k] = [[m['san'].rstrip('+#'), m['white'] + m['draws'] + m['black']] for m in r.get('moves') or []]; s.n += 1; time.sleep(.6)
        if s.n % 40 == 0: json.dump(s.c, open(CACHE, 'w'))
        return s.c[k]
class Coach:
    def __init__(s, sf, depth): s.e = chess.engine.SimpleEngine.popen_uci(sf); s.e.configure({'Threads': max(1, os.cpu_count() or 1), 'Hash': 512}); s.d = depth; s.c = {}
    def look(s, b, n=6, only=None):
        k = (key(b), n, tuple(m.uci() for m in only or ()))
        if k not in s.c:
            r = s.e.analyse(b, chess.engine.Limit(depth=s.d, time=12), multipv=min(n, b.legal_moves.count()), **({'root_moves': only} if only else {}))
            s.c[k] = [(b.san(x['pv'][0]).rstrip('+#'), x['score'].relative.score(mate_score=10000)) for x in r if x.get('pv')]
        return s.c[k]
    def cp(s, b, san):
        m = b.parse_san(san); return s.look(b, 1, [m])[0][1]
def fits(b, s, cid):
    """a move of the set-up that only makes sense in some positions: the Bird's Bb5 needs a knight on c6 (or a check), the Dutch ...Ne4 a white knight on c3"""
    if cid == 'bird' and s == 'Bb5': return b.piece_at(chess.C6) == chess.Piece(2, False) or b.gives_check(b.parse_san(s))
    if cid == 'dutch' and s == 'Ne4': return b.piece_at(chess.C3) == chess.Piece(2, True)
    return True
def own(b, path, C, co, H, spent=0):
    """(move, centipawns, why, how much worse than the best); spent = what the choices before in this line cost together: at most 70 in a whole line"""
    L = dict(co.look(b)); best = max(L.values()); legal = {b.san(m).rstrip('+#') for m in b.legal_moves}
    f = C['force'].get(' '.join(path))
    if f in legal: v = L.get(f, None); v = co.cp(b, f) if v is None else v; return f, v, 'set', best - v
    if best > 9000: s = max(L, key=L.get); return s, L[s], 'best', 0
    # one answer to the same question, in every line (Kyenzo: "zorg dat het altijd zo goed mogelijk op elkaar lijkt"): against the London, ...Bd6 always gets Bg3
    s = (C.get('answer') or {}).get(path[-1] if path else '')
    if s in legal:
        v = L[s] if s in L else co.cp(b, s)
        if best - v <= 30: return s, v, 'one answer', best - v
    for s in C['setup'][:6] if C.get('like') else ():      # one plan above everything: the first moves of the set-up come before his own habits when they cost little
        if s in legal and s not in path_own(path, C) and fits(b, s, C['id']):
            v = L[s] if s in L else co.cp(b, s)
            if best - v <= min(C['like'], 110 - spent): return s, v, 'set-up', best - v
    h = H.get(key(b)) or {}; n = sum(h.values())
    if h:
        s = max(h, key=h.get)
        if h[s] >= 3 and h[s] >= .5 * n and s in legal:
            v = L[s] if s in L else co.cp(b, s)
            if best - v <= min(35, 75 - spent): return s, v, 'his %d/%d' % (h[s], n), best - v
    for s in C['setup']:
        if s in legal and s not in path_own(path, C) and fits(b, s, C['id']):
            v = L[s] if s in L else co.cp(b, s)
            if best - v <= min(25, 65 - spent): return s, v, 'set-up', best - v
    s = max(L, key=L.get); return s, L[s], 'best', 0
def path_own(path, C): return set(path[(0 if C['side'] == 'w' else 1)::2])
def grow(b, path, no, reach, C, co, ex, H, st, spent=0):
    """the opponent's replies here, with our answer behind each; no = the number of this reply"""
    M = ex.ask(b); tot = sum(n for _, n in M); out = []; me = not b.turn
    if tot < 150: R = [(co.look(b, 1)[0][0], None, False)]
    else:
        sm = C.get('small'); lim = (max(C['first'], .04) if sm else C['first']) if no == 0 else (SMALL if sm else SHARE).get(no, .34); cap = (SCAP if sm else CAP).get(no, 1); R = [(s, n / tot, False) for s, n in M if n / tot >= lim][:cap] or [(M[0][0], M[0][1] / tot, False)]
        base = -co.look(b, 1)[0][1]
        for s, n in M[:9]:
            if any(s == r[0] for r in R) or n / tot < .055 or len(R) >= cap + 1: continue
            b.push_san(s); v = co.look(b, 1)[0][1]; b.pop()
            if v - base >= 130 and v >= 120: R.append((s, n / tot, True))
    for s, p, bad in R:
        if s not in {b.san(m).rstrip('+#') for m in b.legal_moves}: continue
        r = reach * (p if p is not None else .5); b.push_san(s); node = {'m': s, 'p': None if p is None else round(100 * p, 1), 'r': round(100 * r, 3)}
        if bad: node['bad'] = 1
        if b.is_game_over(): b.pop(); continue
        a, v, why, loss = own(b, path + [s], C, co, H, spent); b.push_san(a); st['own'] += 1; mine = {'m': a, 'e': v, 'why': why, 'loss': loss}; k = no + 2
        most = 10 if r >= .06 else 9 if r >= .02 else 8 if r >= .006 else 7
        won = v >= 320; after = node.get('bad') or st.get('won', 0)
        if not b.is_game_over() and not (won and st.get('won', 0) >= 1) and k < most and not (bad and k > 14):
            w0 = st.get('won', 0); st['won'] = w0 + 1 if won else 0; mine['c'] = grow(b, path + [s, a], no + 1, r, C, co, ex, H, st, spent + max(0, loss)); st['won'] = w0
        node['c'] = [mine]; out.append(node); b.pop(); b.pop()
    return out
def lines(L): return sum(lines(n['c']) if n.get('c') else 1 for n in L)
def settings(C): return hashlib.md5(json.dumps({k: v for k, v in C.items() if k != 'id'}, sort_keys=True).encode()).hexdigest()[:12]
def build(a):
    tok = os.environ.get('LICHESS_TOKEN') or ''; G = json.load(open(GAMES)); ex = Explorer(tok); co = Coach(a.sf, a.depth)
    try: D = json.load(open(OUT))
    except Exception: D = {'courses': {}}
    D['built'] = int(time.time()); D.setdefault('set', {})      # 9.138.0: a course whose settings did not change stays as it is
    for cid, C in COURSES.items():
        if a.only and cid not in a.only.split(','): continue
        h = settings(C)
        if D['set'].get(cid) == h and cid in D['courses'] and not a.only: print(cid, 'same settings: kept'); continue
        D['set'][cid] = h
        C['id'] = cid; b = chess.Board(); root = []; at = root
        for s in C['start']: b.push_san(s); n = {'m': s}; at.append(n); n['c'] = []; at = n['c']
        st = {'own': 0}; at.extend(grow(b, list(C['start']), 0, 1.0, C, co, ex, G[cid], st)); D['courses'][cid] = root
        print(cid, 'lines', lines(root), 'own moves', st['own'], 'explorer', ex.n, flush=True); json.dump(D, open(OUT, 'w'), separators=(',', ':')); json.dump(ex.c, open(CACHE, 'w'), separators=(',', ':'))
    co.e.quit()
def main():
    p = argparse.ArgumentParser(); p.add_argument('do', choices=['build', 'apply', 'show']); p.add_argument('--sf', default='/usr/games/stockfish'); p.add_argument('--depth', type=int, default=18); p.add_argument('--only', default=''); a = p.parse_args()
    if a.do == 'build': build(a)
    else:
        sys.path.insert(0, os.path.join(ROOT, 'tools')); import small_course_apply; (small_course_apply.show if a.do == 'show' else small_course_apply.apply)(a)
if __name__ == '__main__': main()
