#!/usr/bin/env python3
"""LC206 (9.141.0): what a student won since the first day in the app, and the students with a result first in the Creator Studio; on the SQL chain of tests/lc202_sql.test.py.
Only games after that day count, in one kind of game on one site, the middle of three; a climb from before the app is never a result here. Run: python3 tests/lc206_sql.test.py (PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src = open(os.path.join(ROOT, 'tests', 'lc149_sql.test.py')).read()
exec(compile(src[:src.index('# ================= 1. no names, no links')].replace("DB = 'lc149'", "DB = 'lc206'"), 'lc149-setup', 'exec'))
apply('lc202', S('20270106100000_lc202_student_moments.sql')); F = '20270109100000_lc206_student_results.sql'; apply('lc206', S(F)); apply('lc206 again', S(F))
k = [0]
def game(dev, days, rating, tc='600', joined=30, site='chesscom', uid=None, tok=None):
    k[0] += 1; PG("insert into public.lc147_games (device, uid, token, game_key, site, pgn, color, rating, played_at, created_at) values ('%s', %s, %s, 'cc:%d', '%s', '[TimeControl \"%s\"]\n\n1. e4 e5 2. Nf3 Nc6', 'w', %d, now() - interval '%s days', now() - interval '%s days')" % (dev, "'%s'" % uid if uid else 'null', "'%s'" % tok if tok else 'null', k[0], site, tc, rating, days, joined)); return PG("select max(id) from public.lc147_games")
res = lambda w: PG("select public._lc206_result('%s')" % w) or None
ok([PG("select public._lc206_class('[TimeControl \"%s\"]')" % t) for t in ('600', '180+2', '60', '1/86400', '300+5', '900+10')] == ['rapid', 'blitz', 'bullet', 'daily', 'blitz', 'rapid'], 'the kind of game comes from the clock'); ok(PG("select public._lc206_class('1. e4')") == '', 'no clock: nothing')
A = 'd-aaaaaaaaaaaa'
for d, r in ((40, 1000), (35, 1010), (31, 1005), (20, 1050), (9, 1090), (4, 1100), (1, 1085)): ga = game(A, d, r)
r = res(A); ok(r == {'from': 1005, 'to': 1090, 'gain': 85, 'days': 29, 'cls': 'rapid', 'site': 'chesscom'}, 'from the first day here to the newest three games: %s' % r)
B = 'd-bbbbbbbbbbbb'
for d, r in ((90, 500), (80, 700), (70, 900), (32, 1100), (31, 1101), (30.5, 1102), (10, 1100), (5, 1099), (1, 1101)): game(B, d, r)
ok(res(B) is None, 'a climb of 600 from before the app is no result of the app')
C = 'd-cccccccccccc'
for d, r, t in ((31, 400, '60'), (31, 1500, '600'), (30, 405, '60'), (3, 1500, '600'), (2, 1490, '600'), (1, 1495, '600'), (1, 400, '60')): game(C, d, r, t)
ok(res(C) is None, 'bullet and rapid are never compared'); D = 'd-dddddddddddd'
for d, r in ((31, 1000), (30, 1000), (29, 1000), (27, 1100), (26, 1100), (25, 1100)): game(D, d, r)
ok(res(D) is None, 'five days is too short'); ok(res('') is None and res('d-nobodynobody') is None, 'nobody: nothing')
E = 'd-eeeeeeeeeeee'
for d, r in ((31, 800), (30, 800), (29, 805), (9, 820), (4, 820), (1, 818)): ge = game(E, d, r)
ok(res(E)['gain'] == 20, 'a small one counts from ten on')
# ---- the order
fen = FEN.rsplit(' ', 1)[0]
def mom(g_, n, loss): PG("insert into public.lc147_moments (game_id, ply, fen, san, best, kind, loss) values (%s, 9, '%s %d', 'Qh5', 'Nf3', 'bad', %d)" % (g_, fen, n, loss))
gb = PG("select max(id) from public.lc147_games where device = '%s'" % B); mom(gb, 60, 90); mom(ge, 61, 20); mom(ga, 62, 30)
r = q("select public.lc147_pick('bad', true, true)", OWN); ok(r['san'] == 'Qh5' and r['res'] and r['res']['gain'] == 85 and r['rating'] == 1085, 'the student who won the most comes first, also with a smaller mistake: %s' % r.get('res')); ok(not r['name'], 'still without a name')
PG("update public.lc147_moments set used_at = now() where id = %s" % r['id']); r = q("select public.lc147_pick('bad', true, true)", OWN); ok(r['res']['gain'] == 20, 'then the next one'); PG("update public.lc147_moments set used_at = now() where id = %s" % r['id']); r = q("select public.lc147_pick('bad', true, true)", OWN); ok(r['res'] is None and r['loss'] == 90, 'then the others, as before')
r = q("select public.lc149_student_game(true)", OWN); ok(r['ok'] and r['res'] and r['res']['gain'] == 85 and str(r['id']) == str(ga), 'a whole game: the same order')
ok('_error' in q("select public._lc206_result('%s')" % A, U1) and '_error' in q("select public.lc147_pick('bad', true, true)", U1) and '_error' in q("select public.lc149_student_game(true)", U1), 'closed for players')
print('\n%d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
