#!/usr/bin/env python3
"""The course never teaches a move that Stockfish finds clearly weaker (9.136.0, asked by Kyenzo on 26 Dec 2026: "verander de zetten die volgens Stockfish niet goed zijn").
  find   lists the moves of the student that lose half a pawn or more at a quick look (tools/stronger_candidates.json)
  build  (on GitHub, workflow "Stronger moves") looks again, much deeper; a move that still loses 60 centipawns or more is replaced by the better one, with a few moves behind
         it (the replies players really play, tools/small_course.py grow). It also plays on the lines that stop right after a choice (tools/one_line_stubs.json).
  apply  writes the result of build into content.json, with notes from the board. Report: tools/stronger.md
What stays: a move on the path of a chapter (the gambit is the chapter), and a move after which the student is still winning (+2.5 or more, loss under a piece)."""
import argparse, json, os, re, sys, chess, chess.engine
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'tools')); import small_course as S
CAND = os.path.join(ROOT, 'tools', 'stronger_candidates.json'); STUB = os.path.join(ROOT, 'tools', 'one_line_stubs.json'); OUT = os.path.join(ROOT, 'tools', 'stronger.json')
def kids(n): return n.get('c') or []
def trees(): return [t for t in json.load(open(os.path.join(ROOT, 'content.json'), encoding='utf-8'))['trees'] if 'Model' not in t['group']]
def find(a):
    E = json.load(open(a.evals)); out = []; seen = set()
    def ev(k): x = E.get(k) or {}; return x['l'][0][0] if 'l' in x else None
    for t in trees():
        me = t['side'] == 'w'; own = [x.rstrip('+#') for x in re.sub(r'\d+\.(\.\.)?', ' ', t['path'].split('{')[0]).split()]
        def walk(L, b, path):
            for n in L:
                m = b.parse_san(n['m']); k0 = b.epd()
                if b.turn == me and [x.rstrip('+#') for x in path + [n['m']]] != own[:len(path) + 1]:
                    b.push(m); k1 = b.epd(); b.pop(); x, y = ev(k0), ev(k1); g = 1 if me else -1
                    if x is not None and y is not None:
                        x, y = max(-1500, min(1500, x * g)), max(-1500, min(1500, y * g)); d = x - y
                        if d >= 45 and (y < 250 or d >= 300) and (t['group'], k0, n['m']) not in seen: seen.add((t['group'], k0, n['m'])); out.append({'tree': t['id'], 'path': path + [n['m']], 'loss15': d, 'after15': y})
                b.push(m); walk(kids(n), b, path + [n['m']]); b.pop()
        walk(t['tree'], chess.Board(), [])
    json.dump(out, open(CAND, 'w'), separators=(',', ':')); print(len(out), 'moves to look at again')
def build(a):
    T = {t['id']: t for t in trees()}; co = S.Coach(a.sf, a.depth); ex = S.Explorer(os.environ.get('LICHESS_TOKEN') or ''); R = {'moves': [], 'stubs': []}; H = {}
    def C(t): return {'side': t['side'], 'setup': [], 'force': {}, 'id': '', 'first': .1}
    for i, x in enumerate(json.load(open(CAND))):
        t = T.get(x['tree'])
        if not t: continue
        b = chess.Board(); [b.push_san(s) for s in x['path'][:-1]]; L = co.look(b, 3); best = L[0][1]; san = x['path'][-1].rstrip('+#'); now = dict(L).get(san); now = co.cp(b, san) if now is None else now; d = best - now
        row = {'tree': x['tree'], 'path': x['path'], 'best': L[0][0], 'cp': best, 'now': now, 'loss': d}
        if d >= 60 and (now < 250 or d >= 300):
            c = b.copy(); c.push_san(L[0][0]); row['c'] = S.grow(c, x['path'][:-1] + [L[0][0]], 4, .01, C(t), co, ex, H, {'own': 0}) if not c.is_game_over() and best < 9000 else []
        R['moves'].append(row)
        if i % 20 == 19: print(i + 1, 'looked at', sum('c' in m for m in R['moves']), 'replaced', flush=True); json.dump(R, open(OUT, 'w'), separators=(',', ':'))
    for x in json.load(open(STUB)) if os.path.exists(STUB) else []:
        t = T.get(x['tree'])
        if not t: continue
        b = chess.Board(); [b.push_san(s) for s in x['path']]
        if not b.is_game_over(): R['stubs'].append({'tree': x['tree'], 'path': x['path'], 'c': S.grow(b, x['path'], 3, .02, C(t), co, ex, H, {'own': 0})})
    co.e.quit(); json.dump(R, open(OUT, 'w'), separators=(',', ':')); json.dump(ex.c, open(S.CACHE, 'w'), separators=(',', ':')); print('done:', len(R['moves']), 'looked at,', sum('c' in m for m in R['moves']), 'replaced,', len(R['stubs']), 'lines played on')
if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('do', choices=['find', 'build', 'apply']); p.add_argument('--evals', default=''); p.add_argument('--sf', default='/usr/games/stockfish'); p.add_argument('--depth', type=int, default=22); a = p.parse_args()
    if a.do == 'apply': import small_course_apply; small_course_apply.stronger(a)
    else: {'find': find, 'build': build}[a.do](a)
