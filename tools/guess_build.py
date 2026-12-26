#!/usr/bin/env python3
"""Guess my move (LC195, 9.138.0, asked by Kyenzo on 26 Dec 2026): won games of his own, with twelve moments each where the player finds the next move.
A game counts when he won it without a mistake, played 40 to 84 half-moves, and at most two others from the same opening are in the list. A moment counts when his move
is good (at most 25 centipawns under the best one), the choice is real (four legal moves or more, no plain recapture, not the only move that keeps the result by force of
being the only capture back) and it comes after the opening. Per moment Stockfish gives every sensible move and what it costs: the page needs no engine.
Run: python3 tools/guess_build.py --games <folder with games-*.json>   -> data/guess.json. Needs python-chess and Stockfish."""
import argparse, collections, glob, json, os, re, chess, chess.engine
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BANDS = [(700, 1200), (1200, 1600), (1600, 2200)]
def sans(pgn):
    t = re.sub(r'\{[^}]*\}|\([^)]*\)', '', pgn.split('\n\n', 1)[-1]); return re.findall(r'O-O-O[+#]?|O-O[+#]?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?', t)
def main():
    p = argparse.ArgumentParser(); p.add_argument('--games', required=True); p.add_argument('--sf', default='/usr/games/stockfish'); p.add_argument('--each', type=int, default=20); p.add_argument('--depth', type=int, default=15); p.add_argument('--threads', type=int, default=1); a = p.parse_args()
    G = [g for f in glob.glob(os.path.join(a.games, 'games-*.json')) for g in json.load(open(f, encoding='utf-8'))]
    good = [g for g in G if g['result'] == 'win' and 40 <= g['plies'] <= 84 and (g['acc_me'] or 0) >= 84 and not g['counts'].get('blunder') and not g['counts'].get('mistake') and g['time_class'] in ('rapid', 'blitz') and abs(g['opp_rating'] - g['my_rating']) < 250]
    E = chess.engine.SimpleEngine.popen_uci(a.sf); E.configure({'Threads': a.threads, 'Hash': 256}); out = []
    for lo, hi in BANDS:
        L = sorted([g for g in good if lo <= g['my_rating'] < hi], key=lambda g: (-(g['counts'].get('brilliant', 0) * 6 + g['counts'].get('great', 0) * 2) - (g['acc_me'] - 84) / 4 - (g['time_class'] == 'rapid') * 2, g['id'])); used = collections.Counter(); n = 0
        for g in L:
            if n >= a.each: break
            fam = ' '.join((g['opening'] or '?').split()[:2])
            if used[fam] >= 2: continue
            me = g['color'] == 'w'; b = chess.Board(); M = []; Q = []; ok = True; last_cap = None
            for s in sans(g['pgn']):
                try: m = b.parse_san(s)
                except ValueError: ok = False; break
                if b.turn == me and b.ply() >= 14 and len(Q) < 12 and b.legal_moves.count() >= 4 and not (b.is_capture(m) and last_cap == m.to_square) and not (b.is_check() and b.legal_moves.count() < 5):
                    r = E.analyse(b, chess.engine.Limit(depth=a.depth), multipv=12); D = {x['pv'][0].uci(): x['score'].relative.score(mate_score=10000) for x in r if x.get('pv')}; best = max(D.values()); his = D.get(m.uci())
                    if his is not None and best - his <= 25 and (best < 1200 or len(Q) >= 10):
                        Q.append([b.ply(), {u: min(999, max(0, best - v)) for u, v in D.items() if best - v <= 320}])
                last_cap = m.to_square if b.is_capture(m) else None; M.append(b.san(m)); b.push(m)
            if not ok or len(Q) < 10: continue
            used[fam] += 1; n += 1
            out.append({'id': str(g['id']), 'r': g['my_rating'], 'o': g['opp_rating'], 't': g['time_class'], 'c': g['color'], 'op': re.sub(r'\s+', ' ', g['opening'] or '')[:60], 'y': int(re.search(r'\[Date "(\d{4})', g['pgn']).group(1)), 'a': g['acc_me'], 'e': 'mate' if b.is_checkmate() else g['termination'], 'm': ' '.join(M), 'q': Q})
            print(len(out), g['my_rating'], out[-1]['op'], len(M), len(Q), flush=True)
    E.quit(); json.dump({'v': 1, 'games': out}, open(os.path.join(ROOT, 'data', 'guess.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print(len(out), 'games', os.path.getsize(os.path.join(ROOT, 'data', 'guess.json')), 'bytes')
if __name__ == '__main__': main()
