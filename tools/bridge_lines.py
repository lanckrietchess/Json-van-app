#!/usr/bin/env python3
"""The bridge from an opening line to a middlegame plan (content.json lists.bridge[].line) names a line by its id: the chapter and a hash of its moves. When the lines of a
chapter change, the id changes too. This finds, for every bridge, the line that really goes through the position of the bridge (the lowest level first, the shortest first).
Run after every change of the opening trees: python3 tools/bridge_lines.py [--write]"""
import json, os, re, sys, chess
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = os.path.join(R, 'content.json'); C = json.load(open(P, encoding='utf-8'))
def fnv(s):
    h = 2166136261
    for ch in s: h = ((h ^ ord(ch)) * 16777619) & 0xffffffff
    d = '0123456789abcdefghijklmnopqrstuvwxyz'; o = ''
    while h: h, r = divmod(h, 36); o = d[r] + o
    return o or '0'
key = lambda b: ' '.join(b.fen().split(' ')[:2])
def lines(t):
    """(id, level, moves, the positions on the way) of every line the app makes of this chapter"""
    out = {}
    for k in (2, 3, 4, 5):
        def w(L, b, p, pos):
            L = [n for n in L if n.get('l', 1) <= k and k not in (n.get('x') or [])]
            if not L and p:
                i = t['id'] + '--' + fnv(' '.join(p))
                if i not in out: out[i] = (i, k, p[:], pos[:])
            for n in L: b.push_san(n['m']); w(n.get('c') or [], b, p + [re.sub(r'[+#!?]', '', n['m'])], pos + [key(b)]); b.pop()
        w(t['tree'], chess.Board(), [], [])
    return list(out.values())
def main():
    L = {}; n = 0; lost = []
    for t in C['trees']: L.setdefault(t['group'], []).extend(lines(t))
    have = {x[0] for v in L.values() for x in v}
    for b in C['lists'].get('bridge') or []:
        want = ' '.join(b['fen'].split(' ')[:2]); A = sorted((x for x in L.get(b['repertoire'], []) if want in x[3]), key=lambda x: (x[1], len(x[2])))
        if b.get('line') in {x[0] for x in A} or not A and b.get('line') in have: continue
        if not A:      # the course answers one move earlier now: the first line of the same chapter
            lost.append((b['id'], b['repertoire'], b['title'], b.get('line'))); A = [x for x in L.get(b['repertoire'], []) if x[0].split('--')[0] == str(b.get('line')).split('--')[0]]
            if not A: b.pop('line', None); continue
        b['line'] = A[0][0]; n += 1
    print(n, 'bridges point at another line,', len(lost), 'position(s) no longer in the course'); [print('  ', x) for x in lost]
    if '--write' in sys.argv: open(P, 'w', encoding='utf-8').write(json.dumps(C, ensure_ascii=False, indent=1) + '\n')
if __name__ == '__main__': main()
