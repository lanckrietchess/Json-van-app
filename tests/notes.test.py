#!/usr/bin/env python3
"""The notes of the opening courses (tools/notes_clean.py, 9.129.0). Run: python3 tests/notes.test.py   (needs: pip install chess)
 1. Only texts changed: moves, lines, levels, chapters and arrows are the same as in the version before the clean-up (when that commit is in this clone).
 2. The tool has nothing left to do on content.json (running it twice changes nothing).
 3. No text for the maker, no lesson numbers, no notes of the other colour, at most three notes on a move, no empty note, no doubled word.
 4. Every sentence about what a move does ("It pins the knight on f3 to the queen") is still what the board says.
 5. Every numbered variation written in a note can be played."""
import json, os, re, subprocess, sys
import chess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'tools'))
import notes_clean as K
BEFORE = '5b47af8'          # main before 9.129.0
C = json.load(open(os.path.join(ROOT, 'content.json'), encoding='utf-8')); ok = bad = 0
def eq(name, a, b):
    global ok, bad
    if a == b: ok += 1; print('ok  ', name)
    else: bad += 1; print('FAIL', name, '\n     got ', str(a)[:900], '\n     want', str(b)[:300])

def bones(c):
    def w(n): return {k: ([w(y) for y in v] if k == 'c' else v) for k, v in n.items() if k != 'n'}
    return {'trees': [{k: ([w(y) for y in v] if k == 'tree' else v) for k, v in t.items()} for t in c['trees']], **{k: v for k, v in c.items() if k != 'trees'}}
old = subprocess.run(['git', 'show', BEFORE + ':content.json'], cwd=ROOT, capture_output=True, text=True)
if old.returncode == 0 and '--no-base' not in sys.argv: eq('only texts changed: every move, line, level, chapter, arrow and every other list is the same', bones(json.loads(old.stdout)) == bones(C), True)
else: print('skip the version before the clean-up is not in this clone')

log, miss, nofull = K.clean(json.loads(json.dumps(C)))
eq('the tool has nothing left to do', [l[1] for l in log], [])

N = []
def walk(t, n, b, p):
    a = b.copy(stack=False); a.push(b.parse_san(n['m'])); q = p + [n['m']]
    for x in n.get('n') or []: N.append((t, q, n, b, a, x))
    if len(n.get('n') or []) > 3: N.append((t, q, n, b, a, None))
    for y in n.get('c') or []: walk(t, y, a, q)
for t in C['trees']:
    for r in t['tree']: walk(t, r, chess.Board(), [])
at = lambda r: r[0]['id'] + ' ' + K.num(r[1])[-50:]
eq('at most three notes on a move', [at(r) for r in N if r[5] is None], []); N = [r for r in N if r[5] is not None]
MAKER = re.compile(r'python-chess|\bOCR\b|sourcebook|source scan|[Ll]esson \d|LESSON \d|[Cc]ursus|Speedcourse|easy to sell|your students|Students hate|cross-check|the authors|I met this position|\bTODO\b|\bundefined\b')
eq('no text for the maker, no lesson numbers', [at(r) + ': ' + MAKER.search(r[5]).group(0) for r in N if MAKER.search(r[5])], [])
eq('no empty note', [at(r) for r in N if not r[5].strip()], [])
eq('no doubled word', [at(r) + ': ' + m.group(0) for r in N for m in [re.search(r'\b([A-Za-z]{2,}) \1\b(?!-)', r[5])] if m and m.group(1).lower() not in ('that', 'had')], [])
eq('no Dutch left', [at(r) + ': ' + m.group(0) for r in N for m in [re.search(r'\b(het|een|niet|zwart|wit|paard|loper|toren|omdat|maar|deze)\b', r[5])] if m], [])

# what a move does, read off the board again
W = 0; wrong = []
for t, q, n, b, a, x in N:
    if not x.startswith('I had this position '): continue
    W += 1; g = chess.Board(); took = None
    for s in q[:-1]: v = g.parse_san(s); took = v.to_square if g.is_capture(v) else None; g.push(v)
    mv = g.parse_san(q[-1]); f = ' '.join(K.facts(g, mv, took == mv.to_square))
    if f not in x: wrong.append(at((t, q)) + ': ' + x[:120])
eq('the short lines say what the move does (' + str(W) + ')', wrong, [])

# numbered variations
SAN = r'(?:O-O-O|O-O|[KQRBN][a-h1-8]?[a-h1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8](?:=[QRBN])?|[a-h][1-8](?:=[QRBN])?)[+#]?[!?]*'
TOK = re.compile(r'(\d{1,3})\.(\.\.|…)?\s?(%s)|(?<![\w/-])(%s)(?![\w-])' % (SAN, SAN))
def play(b, m):
    for y in (re.sub(r'[!?]+$', '', m), re.sub(r'[!?+#]+$', '', m)):
        try: return b.parse_san(y)
        except Exception: pass
seen = 0; impossible = []
for t, q, n, b, a, x in N:
    k = len(q); boards = [chess.Board()]; g = chess.Board()
    for s in q: g.push(g.parse_san(s)); boards.append(g.copy(stack=False))
    sub = {}
    def deeper(m, g, ply, d):
        sub.setdefault(ply, []).append(g)
        if d < 16:
            for y in m.get('c') or []: h = g.copy(stack=False); h.push(h.parse_san(y['m'])); deeper(y, h, ply + 1, d + 1)
    deeper(n, boards[-1], k, 0); cur = None; last = -9
    for m in TOK.finditer(x):
        if m.group(1):
            ply = (int(m.group(1)) - 1) * 2 + (1 if m.group(2) else 0); seen += 1
            cand = [c for c in cur or [] if (c.fullmove_number - 1) * 2 + (0 if c.turn else 1) == ply] + ([boards[ply]] if ply <= k else []) + sub.get(ply, [])
            nxt = []
            for c in cand:
                v = play(c, m.group(3))
                if v: h = c.copy(stack=False); h.push(v); nxt.append(h)
            if nxt: cur = nxt[:60]
            else:
                if cand: impossible.append(at((t, q)) + ': ' + x[max(0, m.start() - 30):m.end() + 20].replace('\n', ' '))
                cur = None
        elif cur and m.start() - last <= 3:
            nxt = []
            for c in cur:
                v = play(c, m.group(4))
                if v: h = c.copy(stack=False); h.push(v); nxt.append(h)
            cur = nxt or None
        last = m.end()
KNOWN = ('5...gxf6 is a completely different', 'spending two or three moves', 'with 4.cxd5 or 4.Nc3', '10.Be2, or 10.Nxd7', '10.Nxd7 Qxd7 11.Be2', 'while the sharper 10.Nxc6', 'such as 13...e5', 'Advance 4.dxc5', 'Anti-Moscow 6.Bh4', 'The Meran with 9.a3',
         'The Moscow with 6.Bxf6', 'Against 6.Bh4 the gambit', 'and with 4.c4 the Panov', 'Semi-Slav 11...Rc8')     # these name a move of ANOTHER opening of the same course
left = [i for i in impossible if not any(k[:18] in i or i.split(': ', 1)[1].strip() in k or k in i for k in KNOWN)]
eq('every numbered variation can be played (' + str(seen) + ' numbered moves)', left, [])
print(ok, 'passed,', bad, 'failed'); sys.exit(1 if bad else 0)
