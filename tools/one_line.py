#!/usr/bin/env python3
"""One move of your own per position (9.136.0, asked by Kyenzo on 26 Dec 2026: "zorg dat er in openingen altijd maar 1 lijn is ... altijd maar 1 correcte lijn, en verander
de zetten die volgens Stockfish niet goed zijn"). For every position in the opening courses where it is the student's move, this finds the ones with more than one
move of his own (in one chapter, or over chapters of the same course) and keeps one:
  1. a move that is more than 30 centipawns worse than the best one is out,
  2. of the others the one Kyenzo really plays (his own games, at least 60 % of the times he had the position, five times or more),
  3. else the one with the longest study behind it (his own first choice).
The other moves leave, with what came after them; a chapter that loses its last line leaves too, and says so in the report. The opponent's moves all stay.
Run: python3 tools/one_line.py --games <folder with games-*.json> [--write]   Report: tools/one_line_report.md. Needs python-chess and Stockfish."""
import argparse, collections, glob, json, os, re, chess, chess.engine
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ap = argparse.ArgumentParser(); ap.add_argument('--games', required=True); ap.add_argument('--write', action='store_true'); ap.add_argument('--depth', type=int, default=20); ap.add_argument('--sf', default='/usr/games/stockfish'); ap.add_argument('--content', default=os.path.join(ROOT, 'content.json'))
BY_HAND = {   # decided by hand, from Kyenzo's own notes in the course: position after these moves -> (move, why)
 'e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3': ('e6', 'his note: our choice, the same structure as the Semi-Slav'),
 'd4 c6 c4 d5 Nc3 Nf6 Nf3 e6 e3 Nbd7 Bd3 dxc4 Bxc4 b5 Bd3 Bb7 a3': ('Bd6', 'his note: now standard, better than the older 9...b4'),
 'd4 d6 Nf3 Nf6 e3 g6': ('Nbd2', 'the same plan as against every other ...g6: Nbd2 and then e4'),
 'd4 d5 Nf3 e6 e3 Nf6 Bd3 Be7': ('O-O', 'Stockfish likes it better and there is more study behind it; c3 follows right after'),
 'd4 c6 c4 d5 Nc3 Nf6 Nf3 e6 e3 Nbd7 Bd3 dxc4 Bxc4 b5 Bb3': ('Bb7', 'the same move as against 8.Bd3 and 8.Be2'),
 'f4 Nf6 Nf3 g6 e3 Bg7 b3 O-O Bb2 d6 Be2 Nc6': ('O-O', 'the bishop has its square already: castle'),
 'f4 Nf6 Nf3 e6 e3 d5 b3 c5 Bb5+ Bd7 a4 a6': ('Bxd7', 'the same trade as on c6 in every other line'),
}
def after(line):
    b = chess.Board(); [b.push_san(x) for x in line.split()]; return ' '.join(b.fen().split(' ')[:4])
KEEP = {after(k): v for k, v in BY_HAND.items()}
def kids(n): return n.get('c') or []
def key(b): return ' '.join(b.fen().split(' ')[:4])
def num(p): return ' '.join((str(i // 2 + 1) + '.' if i % 2 == 0 else '') + m for i, m in enumerate(p))
def size(n): return 1 + sum(size(x) for x in kids(n))
def sans(pgn):
    t = re.sub(r'\{[^}]*\}|\([^)]*\)', '', pgn.split('\n\n', 1)[-1]); return re.findall(r'O-O-O[+#]?|O-O[+#]?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?', t)
def played(folder, want):
    """how often he played what in the positions we ask about"""
    H = collections.defaultdict(collections.Counter)
    for f in sorted(glob.glob(os.path.join(folder, 'games-*.json'))):
        for g in json.load(open(f, encoding='utf-8')):
            b = chess.Board(); me = g['color'] == 'w'
            for s in sans(g['pgn'])[:60]:
                try: m = b.parse_san(s)
                except ValueError: break
                if b.turn == me:
                    k = key(b)
                    if k in want: H[k][b.san(m).rstrip('+#')] += 1
                b.push(m)
    return H
def main():
    a = ap.parse_args(); C = json.load(open(a.content, encoding='utf-8')); T = [t for t in C['trees'] if 'Model' not in t['group']]
    P = collections.defaultdict(dict); at = {}
    def walk(L, b, path, t, me):
        for n in L:
            m = b.parse_san(n['m'])
            if b.turn == me: k = (t['group'], key(b)); d = P[k].setdefault(b.san(m).rstrip('+#'), [0, []]); d[0] += size(n); d[1].append((t['id'], path + [n['m']])); at.setdefault(k, (path[:], b.fen()))
            b.push(m); walk(kids(n), b, path + [n['m']], t, me); b.pop()
    for t in T: walk(t['tree'], chess.Board(), [], t, t['side'] == 'w')
    multi = {k: v for k, v in P.items() if len(v) > 1}; H = played(a.games, {k[1] for k in multi}); E = chess.engine.SimpleEngine.popen_uci(a.sf); E.configure({'Hash': 256, 'Threads': 2}); out = {}; rep = []
    for k in sorted(multi, key=lambda k: (k[0], len(at[k][0]))):
        b = chess.Board(at[k][1]); ev = {}
        for s in multi[k]:
            c = b.copy(); c.push(c.parse_san(s)); ev[s] = -E.analyse(c, chess.engine.Limit(depth=a.depth))['score'].relative.score(mate_score=10000)
        best = max(ev.values()); good = [s for s in ev if best - ev[s] <= 30]; h = H[k[1]]; tot = sum(h.values()); pick, why = '', ''
        if k[1] in KEEP: pick, why = KEEP[k[1]]
        if not pick: his = [s for s in good if h[s] >= 5 and h[s] >= .6 * tot]; pick, why = (his[0], 'he plays it %d of %d times' % (h[his[0]], tot)) if his else ('', '')
        if not pick: pick = max(good, key=lambda s: multi[k][s][0]); why = 'the longest study' if len(good) > 1 else 'the others are weaker'
        out[k] = pick; rep.append((k[0], num(at[k][0]), pick, why, {s: (ev[s], h[s], multi[k][s][0]) for s in ev}))
    E.quit(); gone = collections.Counter(); left = []
    # a kept move with (almost) nothing behind it, while the move that leaves had more: tools/stronger.py plays those a few moves further
    json.dump([{'tree': multi[k][out[k]][1][0][0], 'path': multi[k][out[k]][1][0][1]} for k in multi if multi[k][out[k]][0] <= 3 and max(v[0] for v in multi[k].values()) >= multi[k][out[k]][0] + 3 and len(at[k][0]) <= 24], open(os.path.join(ROOT, 'tools', 'one_line_stubs.json'), 'w'), indent=0)
    def prune(L, b, t, me):
        r = []
        for n in L:
            m = b.parse_san(n['m']); k = (t['group'], key(b))
            if b.turn == me and k in out and b.san(m).rstrip('+#') != out[k]: gone[t['id']] += size(n); continue
            had = bool(kids(n)); b.push(m); c = prune(kids(n), b, t, me); b.pop()
            if had and not c and b.turn != me: gone[t['id']] += 1; continue     # an opponent's move without an answer left
            if had: n['c'] = c
            r.append(n)
        return r
    for t in T:
        t['tree'] = prune(t['tree'], chess.Board(), t, t['side'] == 'w')
        L = t['tree']; p = [x for x in re.sub(r'\d+\.(\.\.)?', ' ', t['path'].split('{')[0]).split()]     # "1.d4 d5 2.Nf3 {Bf5, Nc6}": the part before the choice
        last = re.findall(r'[\w+#=-]+', t['path'].split('{')[1]) if '{' in t['path'] else []
        for s in p:
            L = next((kids(n) for n in L if n['m'].rstrip('+#') == s.rstrip('+#')), None)
            if L is None: break
        if L is None or (last and not any(n['m'].rstrip('+#') in last for n in L)): left.append(t)
    with open(os.path.join(ROOT, 'tools', 'one_line_report.md'), 'w', encoding='utf-8') as f:
        f.write('# One move of your own per position\n\n%d positions had more than one. Per move: evaluation in centipawns for the player, times played by Kyenzo, moves of study behind it.\n\n| Course | After | Kept | Why | All |\n|---|---|---|---|---|\n' % len(rep))
        for r in rep: f.write('| %s | %s | **%s** | %s | %s |\n' % (r[0], r[1], r[2], r[3], ', '.join('%s %+d/%d/%d' % ((s,) + v) for s, v in r[4].items())))
        f.write('\nMoves that left: %d, in %d chapters. Chapters whose own path left: %s\n' % (sum(gone.values()), len(gone), ', '.join(t['id'] for t in left) or 'none'))
    print('%d positions, %d moves leave in %d chapters, chapters without their path: %s' % (len(rep), sum(gone.values()), len(gone), [t['id'] for t in left]))
    if a.write:
        ids = {t['id'] for t in left}; C['trees'] = [t for t in C['trees'] if t['id'] not in ids]; open(a.content, 'w', encoding='utf-8').write(json.dumps(C, ensure_ascii=False, indent=1) + '\n')
if __name__ == '__main__': main()
