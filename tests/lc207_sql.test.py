#!/usr/bin/env python3
"""LC207 (9.141.0): your mistake as a puzzle for a friend: the link, what the page gets, the tries, what the sender sees; on the SQL chain of tests/lc202_sql.test.py.
Nothing but a position and a first name is ever kept. Run: python3 tests/lc207_sql.test.py (PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src = open(os.path.join(ROOT, 'tests', 'lc149_sql.test.py')).read()
exec(compile(src[:src.index('# ================= 1. no names, no links')].replace("DB = 'lc149'", "DB = 'lc207'"), 'lc149-setup', 'exec'))
F = '20270109110000_lc207_friend_puzzle.sql'; apply('lc207', S(F)); apply('lc207 again', S(F))
A, B, C = 'd-aaaaaaaaaaaa', 'd-bbbbbbbbbbbb', 'd-cccccccccccc'; P = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
J = lambda o: "'" + json.dumps(o).replace("'", "''") + "'::jsonb"
make = lambda dev, **o: q("select public.lc207_make('%s', %s)" % (dev, J(dict({'fen': P, 'played': 'h5e5', 'good': ['h5f7'], 'cost': '9.4', 'name': 'Anna'}, **o))), None, 'anon')
r = make(A); ok(r['ok'] and len(r['code']) == 8 and r['name'] == 'Anna', 'a link: %s' % r); K = r['code']
ok(make(A, name='')['code'] == K and make(A, name='Anne-Marie Peeters')['name'] == 'Anne-Marie', 'the same mistake keeps its link, and only a first name is kept')
ok([make(A, **x).get('error') for x in ({'fen': 'x'}, {'fen': P.replace('4p2Q', '4p2Q<b>')}, {'played': 'Qxe5'}, {'good': []}, {'good': ['h5e5']}, {'good': ['<img>']})] == ['position', 'position', 'position', 'answer', 'answer', 'answer'], 'what is no position or no move is refused')
ok([make('d-nnnnnnnnnn%02d' % i, name=n)['name'] for i, n in enumerate(['http://x.be', 'a', 'call 0478', '<b>', "D'Arcy", 'Zoë'])] == ['', '', 'call', '', "D'Arcy", 'Zoë'], 'no address and no code as a name')
g1 = q("select public.lc207_get('%s', '%s')" % (K.lower(), B), None, 'anon'); ok(g1['ok'] and g1['fen'] == P and g1['good'] == ['h5f7'] and g1['played'] == 'h5e5' and float(g1['cost']) == 9.4 and g1['name'] == 'Anne-Marie' and not g1['mine'] and g1['tried'] == 0, 'the page gets the position, never the device of the sender')
ok(A not in json.dumps(g1) and q("select public.lc207_get('ZZZZZZZZ')", None, 'anon')['error'] == 'unknown' and q("select public.lc207_get('%s', '%s')" % (K, A), None, 'anon')['mine'], 'a wrong code says so, and the sender is known')
T = lambda dev, **o: q("select public.lc207_try('%s', '%s', %s)" % (K, dev, J(o)), None, 'anon')
T(B, n=1, found=False); T(B, n=2, found=True, name='Bob'); T(B, n=7, found=False); T(C, n=1, found=True); T(A, n=1, found=True)
m = q("select public.lc207_mine('%s')" % A, None, 'anon')['items']; ok(len(m) == 1 and [m[0][k] for k in ('tried', 'found', 'first', 'names', 'new', 'opens')] == [2, 2, 1, ['Bob'], 2, 1], 'two tried, two found it, one at once; his own try does not count: %s' % m)
q("select public.lc207_mine('%s', true)" % A, None, 'anon'); ok(q("select public.lc207_mine('%s')" % A, None, 'anon')['items'][0]['new'] == 0 and q("select public.lc207_mine('%s')" % B, None, 'anon')['items'] == [], 'seen is seen, and nobody sees the puzzles of somebody else')
for i in range(21): r = make(C, fen=P.rsplit(' ', 1)[0] + ' %d' % (i + 5))
ok(r.get('error') == 'slow_down', 'twenty a day')
ok('_error' in q("select count(*) from public.lc207_puzzles", None, 'anon') and '_error' in q("select count(*) from public.lc207_tries", U1) and '_error' in q("select public._lc207_name('x')", None, 'anon'), 'the tables are closed')
print('\n%d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
