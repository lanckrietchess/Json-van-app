#!/usr/bin/env python3
"""How much time is this move worth? (9.138.0, LC190's step T). Positions from Kyenzo's own games, in three kinds that Stockfish proves:
  0  a few seconds   they took and you take back, and nothing else comes close; or there is only one legal move
  1  half a minute   nothing hangs, nothing can be won, and four or more moves are within 25 centipawns: improve a piece and save your time
  2  take your time  one move wins (or holds) and the second best is far worse, and it is not a recapture
Writes data/steps/t-<band>.json (24 per rating band): i id, f position, v their last move, w the same in words, a the kind, y why, b the best move.
Run: python3 tools/worth_build.py --games <folder with games-*.json> [--sf /usr/games/stockfish]. The answers are checked again by tests/lc190_truth.test.py."""
import argparse, glob, json, os, random, re, chess, chess.engine
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); VAL = {1: 1, 2: 3, 3: 3, 4: 5, 5: 9, 6: 0}
TIERS = [(0, 800), (800, 1200), (1200, 1600), (1600, 2000), (2000, 9999)]
def sans(p): return re.findall(r'O-O-O[+#]?|O-O[+#]?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?', re.sub(r'\{[^}]*\}|\([^)]*\)', '', p.split('\n\n', 1)[-1]))
def swap(b, m):
    """what a capture wins in the end, both sides taking with the cheapest piece (points)"""
    if b.is_en_passant(m): return 1
    t = b.piece_at(m.to_square); gain = VAL[t.piece_type] if t else 0; c = b.copy(stack=False); c.push(m)
    back = sorted([x for x in c.legal_moves if x.to_square == m.to_square and c.is_capture(x)], key=lambda x: VAL[c.piece_type_at(x.from_square)])
    return gain - max(0, swap(c, back[0])) if back else gain
def hangs(b): return any(b.is_capture(m) and swap(b, m) > 0 for m in b.legal_moves)
def quiet(b):
    if b.is_check() or hangs(b): return False
    c = b.copy(stack=False); c.push(chess.Move.null()); return not c.is_check() and not hangs(c)
class Eng:
    def __init__(s, sf): s.e = chess.engine.SimpleEngine.popen_uci(sf); s.e.configure({'Hash': 64, 'Threads': 1})
    def look(s, b, d, n=5): return [(x['pv'][0], x['score'].pov(b.turn).score(mate_score=10000)) for x in s.e.analyse(b, chess.engine.Limit(depth=d), multipv=min(n, b.legal_moves.count())) if x.get('pv')]
P = lambda cp: ('%.1f' % (abs(cp) / 100)).rstrip('0').rstrip('.')
def kind(b, last_cap, L):
    """(kind, why) or None. L = the best moves with their numbers"""
    s = lambda i: b.san(L[i][0]); n = b.legal_moves.count(); bm, bv = L[0]
    if n == 1: return 0, 'There is only one legal move. Play it, and think while they think.'
    if len(L) < 2: return None
    gap = bv - L[1][1]
    if last_cap is not None and bm.to_square == last_cap and b.is_capture(bm):
        others = [v for m, v in L[1:] if not (m.to_square == last_cap)]
        if others and bv - max(others) >= 200 and gap >= 120 and abs(bv) < 900: return 0, 'They took, you take back. Nothing else comes close, so this costs no time.'
        return None
    if quiet(b) and abs(bv) <= 120 and len(L) >= 4 and bv - L[3][1] <= 25: return 1, 'Nothing hangs and nothing can be won. %s, %s and %s are all about equally good: improve a piece and save your time.' % (s(0), s(1), s(2))
    if gap >= 150 and not b.is_check() and -60 <= bv < 1500 and L[1][1] < 200 and n >= 12:
        if bv >= 9000: return None
        if bv >= 120: return 2, 'This is the moment of the game. Only %s wins something. After %s it is gone: about %s pawns.' % (s(0), s(1), P(gap))
        return 2, 'This is the moment of the game. Only %s holds. %s already costs about %s pawns.' % (s(0), s(1), P(gap))
    return None
def main():
    a = argparse.ArgumentParser(); a.add_argument('--games', required=True); a.add_argument('--sf', default='/usr/games/stockfish'); a.add_argument('--each', type=int, default=8); a = a.parse_args(); rnd = random.Random(26); E = Eng(a.sf)
    G = [g for f in sorted(glob.glob(os.path.join(a.games, 'games-*.json'))) for g in json.load(open(f, encoding='utf-8')) if g['time_class'] != 'bullet']
    for t, (lo, hi) in enumerate(TIERS):
        gs = [g for g in G if lo <= g['my_rating'] < hi]; rnd.shuffle(gs); got = {0: [], 1: [], 2: []}; tried = 0
        for g in gs:
            if all(len(v) >= a.each for v in got.values()) or tried > 6000: break
            b = chess.Board(); me = g['color'] == 'w'; ev = g.get('evals') or []; prev = None; C = []
            for i, s in enumerate(sans(g['pgn'])):
                try: m = b.parse_san(s)
                except ValueError: break
                if b.turn == me and 16 <= i <= 90 and prev and not b.is_game_over():
                    cap = prev[0].to_square if prev[2] else None; jump = abs((ev[i + 1] or 0) - (ev[i] or 0)) if i + 1 < len(ev) else 0
                    want = 0 if (cap is not None and b.is_capture(m) and m.to_square == cap) or b.legal_moves.count() == 1 else 2 if jump >= 150 else 1 if i + 1 < len(ev) and abs(ev[i] or 0) < 120 and jump < 30 else None
                    if want is not None and len(got[want]) < a.each: C.append((want, i, b.fen(), prev, cap))
                prev = (m, b.san(m), b.is_capture(m)); b.push(m)
            rnd.shuffle(C); seen = set()
            for want, i, fen, prev, cap in C:
                if want in seen or len(got[want]) >= a.each: continue
                x = chess.Board(fen); tried += 1
                if want == 1 and not quiet(x): continue
                k = kind(x, cap, E.look(x, 11))
                if not k or k[0] != want: continue
                L = E.look(x, 19); k = kind(x, cap, L)
                if not k or k[0] != want: continue
                seen.add(want); got[want].append({'i': 't%s-%d' % (g['id'], i), 'f': fen, 'v': prev[0].uci(), 'w': prev[1], 'a': want, 'y': k[1], 'b': L[0][0].uci()})
        R = got[0] + got[1] + got[2]; json.dump(R, open(os.path.join(ROOT, 'data', 'steps', 't-%d.json' % t), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print(t, {k: len(v) for k, v in got.items()}, 'tried', tried, flush=True)
    E.e.quit()
if __name__ == '__main__': main()
