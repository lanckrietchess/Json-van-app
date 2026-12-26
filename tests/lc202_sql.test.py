#!/usr/bin/env python3
"""LC202 (9.138.0): the Creator Studio gets a student move that Stockfish confirmed already first; on the SQL chain of tests/lc149_sql.test.py. Run: python3 tests/lc202_sql.test.py (PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src = open(os.path.join(ROOT, 'tests', 'lc149_sql.test.py')).read()
exec(compile(src[:src.index('# ================= 1. no names, no links')].replace("DB = 'lc149'", "DB = 'lc202'"), 'lc149-setup', 'exec'))
F = '20270106100000_lc202_student_moments.sql'; apply('lc202', S(F)); apply('lc202 again', S(F))
PG("insert into public.lc147_games (device, game_key, pgn, color) values ('d-dev9zzzzzzzz', 'cc:9', '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5', 'w')")
gid = PG("select max(id) from public.lc147_games")
for i in range(30): PG("insert into public.lc147_moments (game_id, ply, fen, san, best, kind, loss, created_at) values (%s, %d, '%s', 'Nf3', 'Nf3', 'good', 0, now() - interval '%d minutes')" % (gid, i, FEN, i))
x = PG("insert into public.lc147_moments (game_id, ply, fen, san, best, kind, loss, cls, created_at) values (%s, 40, '%s', 'Qxf7#', 'Qxf7#', 'good', 0, 'brilliant', now() - interval '9 days')" % (gid, FEN))
one = str(PG("select id from public.lc147_moments where cls = 'brilliant'"))
pick = lambda k='good': q("select public.lc147_pick('%s', true, true)" % k, OWN)
r = pick()
ok(r['ok'] and str(r['id']) == one and r['cls'] == 'brilliant' and r['counts']['good'] == 31, 'the confirmed move comes first, also when it is older: %s' % {k: r.get(k) for k in ('id', 'cls', 'counts')})
PG("update public.lc147_moments set hidden = true where id = %s" % one); r = pick(); ok(r['ok'] and r['cls'] in ('', None) and r['counts']['good'] == 30, 'then the others')
ok(pick('bad').get('empty') is True, 'no mistakes: it says so'); ok('_error' in q("select public.lc147_pick('good', true, true)", U1) and '_error' in q("select public.lc147_pick('good', true, true)", None, 'anon'), 'only for the owner')
print('\n%d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
