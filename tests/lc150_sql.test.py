#!/usr/bin/env python3
"""PostgreSQL test for LC150 (9.115.0), on the SQL chain of tests/lc149_sql.test.py: the schedule history (a trigger on the DM
road's snapshot, the member's own put, one row a day, a new row when the Working Points change), the Content Studio queue (only
people whose content permission is on, a name only when they allow it NOW), Mark as recorded, the structured feedback with its
own read-out box, and who may call what. Run: python3 tests/lc150_sql.test.py (PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc149_sql.test.py')).read()
setup = src[:src.index("D1, D2, D3 = ")].replace("'lc149_sql.test.py'", "'lc149_sql.test.py'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc149_sql.test.py'), '__name__': 'lc150'}
exec(compile(setup.replace("DB = 'lc132'", "DB = 'lc150'"), 'lc149-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, U1, U2 = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1', 'U2'])
apply('stub lc59', """create table if not exists public.lc59_links (user_id uuid, email text, site text, uname text, start_rating int, last_rating int, peak_rating int,
  linked_at timestamptz default now(), last_at timestamptz default now(), primary key (user_id, site));""")
apply('lc150', S('20261218200000_lc150_content_studio.sql'))
apply('lc150 again', S('20261218200000_lc150_content_studio.sql'))
D1, D2, D3 = 'd-c150aaaaaaaaa', 'd-c150bbbbbbbbb', 'd-c150ccccccccc'
plan = lambda wps, est=1300: json.dumps({'est': {'est': est, 'low': est - 50, 'high': est + 50}, 'analysed': 40, 'lead': 'M',
    'wps': [{'k': k, 'letter': k, 'elo': 60, 'share': 0.4} for k in wps],
    'mistakes': [{'fen': 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 5 4', 'san': 'Nf6', 'from': 'g8', 'to': 'f6', 'best': 'g6', 'loss': 30, 'k': 'M', 'ph': 'opening', 'side': 'b'}]})

# ================= 1. history =================
PG("insert into public.lc126_invites(token, name, username, site, opened_device) values ('tokCA000001', 'Carla', 'carla_c', 'chesscom', '%s'), ('tokDA000002', 'Dirk', 'dirk_d', 'lichess', '%s')" % (D1, D2))
PG("update public.lc126_invites set plan = '%s' where token = 'tokCA000001'" % plan(['M', 'S']))
ok(PG("select count(*) from public.lc150_plans where who = 't:tokCA000001'") in ('1', 1), 'a DM snapshot lands in the history')
PG("update public.lc126_invites set plan = '%s' where token = 'tokCA000001'" % plan(['M', 'S'], 1320))
ok(PG("select count(*) from public.lc150_plans where who = 't:tokCA000001'") in ('1', 1), 'the same Working Points the same day: the row is updated, not doubled')
EST = PG("select plan #>> '{est,est}' from public.lc150_plans where who = 't:tokCA000001'")
ok(str(EST) == '1320', 'the row holds the newest snapshot: %s' % EST)
PG("update public.lc150_plans set at = now() - interval '30 days' where who = 't:tokCA000001'")
PG("update public.lc126_invites set plan = '%s' where token = 'tokCA000001'" % plan(['S'], 1400))
ok(PG("select count(*) from public.lc150_plans where who = 't:tokCA000001'") in ('2', 2), 'a later snapshot with other Working Points is a new row (before vs now)')
r = q("select public.lc150_plan_put('%s', '%s')" % (D3, plan(['C'])), U2)
ok(r.get('ok') and r.get('saved'), 'a signed-in member stores his own schedule: %s' % r)
r = q("select public.lc150_plan_put('%s', '%s')" % (D3, plan(['C'])), U2)
ok(r.get('ok') and not r.get('saved'), 'twice within 2 minutes: not stored again')
ok('_error' in q("select public.lc150_plan_put('%s', '%s')" % (D3, plan(['C'])), None, 'anon'), 'a guest cannot call lc150_plan_put')
ok(q("select public.lc150_plan_put('%s', '\"x\"')" % D3, U1).get('error') == 'bad_input', 'a non-object plan is refused')

# ================= 2. the queue: permission and names =================
q("""select public.lc141_consent_set('%s', 'tokCA000001', '{"username": true}')""" % D1, None, 'anon')
q("""select public.lc141_consent_set('%s', 'tokDA000002', '{"master": false}')""" % D2, None, 'anon')
PG("update public.lc126_invites set plan = '%s' where token = 'tokDA000002'" % plan(['P']))
Q = q("select public.lc150_queue()", OWN)
refs = [x['ref'] for x in Q.get('schedules', [])]
ok('p:t:tokCA000001' in refs, 'Carla (permission on) is in the schedules: %s' % refs)
ok('p:t:tokDA000002' not in refs, 'Dirk (permission off) is NOT in the queue')
ok('p:u:' + U2 not in refs, 'a member with no permission recorded is not in the queue either')
ok(Q['hidden']['schedules'] >= 2, 'the hidden count says how many have no permission: %s' % Q['hidden'])
ca = [x for x in Q['schedules'] if x['ref'] == 'p:t:tokCA000001'][0]
ok(ca['names'] == {'chess': 'carla_c'}, 'the chess username only (her DM name stays off): %s' % ca['names'])
ok(ca['snaps'] == 2 and ca['first'] and ca['first']['wps'][0]['k'] == 'M' and ca['plan']['wps'][0]['k'] == 'S', 'the first and the newest snapshot come with it')
q("""select public.lc141_consent_set('%s', 'tokCA000001', '{"username": false}')""" % D1, None, 'anon')
ca = [x for x in q("select public.lc150_queue()", OWN)['schedules'] if x['ref'] == 'p:t:tokCA000001'][0]
ok(ca['names'] == {}, 'she switches the name off: the queue drops it at once')
q("""select public.lc141_consent_set('%s', null, '{"game": false}')""" % D1, None, 'anon')
ok('p:t:tokCA000001' not in [x['ref'] for x in q("select public.lc150_queue()", OWN)['schedules']], 'no permission for her games: no schedule (positions are from her games)')
q("""select public.lc141_consent_set('%s', null, '{"game": true, "dm_name": true}')""" % D1, None, 'anon')
ca = [x for x in q("select public.lc150_queue()", OWN)['schedules'] if x['ref'] == 'p:t:tokCA000001'][0]
ok(ca['names'] == {'dm': 'Carla'}, 'DM name on: only the DM name: %s' % ca['names'])

# proof: verified ratings
PG("insert into public.lc59_links(user_id, email, site, uname, start_rating, last_rating, peak_rating, linked_at) values ('%s', 'pro@x.be', 'chesscom', 'pro_pete', 1200, 1330, 1345, now() - interval '20 days')" % U2)
ok(not any(x['ref'] == 'u:' + U2 for x in q("select public.lc150_queue()", OWN)['proof']), 'proof without permission: not listed')
PG("insert into public.lc141_consent(device, uid, master, username, game, feedback, changed) values ('%s', '%s', true, false, true, true, true)" % (D3, U2))
P2 = [x for x in q("select public.lc150_queue()", OWN)['proof'] if x['ref'] == 'u:' + U2]
ok(P2 and P2[0]['start'] == 1200 and P2[0]['now'] == 1330 and P2[0]['days'] >= 20 and P2[0]['tier'] == 'Pro', 'proof: start, now, days and the tier: %s' % (P2 and {k: P2[0][k] for k in ['start', 'now', 'days', 'tier']}))
ok(P2 and P2[0]['names'] == {}, 'proof without the username switch: anonymous')
ok(P2 and P2[0]['first'] and P2[0]['first']['wps'][0]['k'] == 'C', 'proof carries the schedule history of that person')

# ================= 3. feedback =================
r = q("""select public.lc150_feedback_add('%s', null, '{"problem": "I kept hanging pieces", "result": "Gained 80 Elo in 2 weeks <b>", "trigger": "schedule", "rating": "5"}')""" % D3, U2)
ok(r.get('ok'), 'feedback is stored: %s' % r)
row = PG("select problem || ' | ' || result || ' | ' || trigger || ' | ' || quote_ok || ' | ' || rating from public.lc141_feedback where id = %s" % r['id'])
ok(row == 'I kept hanging pieces | Gained 80 Elo in 2 weeks  b | schedule | false | 5', 'cleaned, the read-out box stays off unless ticked: ' + row)
fb = q("select public.lc150_queue()", OWN)['feedback']
ok(not any(x['ref'] == 'f:%s' % r['id'] for x in fb), 'no read-out yes: not in the feedback queue')
r2 = q("""select public.lc150_feedback_add('%s', null, '{"result": "The training schedule fixed my openings", "quote_ok": true, "trigger": "good_game"}')""" % D3, U2)
fb = q("select public.lc150_queue()", OWN)['feedback']
f2 = [x for x in fb if x['ref'] == 'f:%s' % r2['id']]
ok(f2 and f2[0]['quote_ok'] and f2[0]['elo'] == 1330 and f2[0]['tier'] == 'Pro', 'read-out yes: in the queue with the rating and the tier')
ok(q("""select public.lc150_feedback_add('%s', null, '{"problem": "a"}')""" % D3, None, 'anon').get('error') == 'empty', 'an empty answer is refused')
for i in range(5): q("""select public.lc150_feedback_add('d-flood00000001', null, '{"problem": "spam spam"}')""", None, 'anon')
ok(q("""select public.lc150_feedback_add('d-flood00000001', null, '{"problem": "spam spam"}')""", None, 'anon').get('error') == 'slow_down', 'at most 5 a day per device')

# ================= 4. recorded =================
r = q("select public.lc150_mark('p:t:tokCA000001', 'schedule', true)", OWN)
ok(r.get('ok') and r['formats'] == ['schedule'], 'Mark as recorded')
r = q("select public.lc150_mark('p:t:tokCA000001', 'board', true)", OWN)
ok(sorted(r['formats']) == ['board', 'schedule'], 'two formats on one item')
ca = [x for x in q("select public.lc150_queue()", OWN)['schedules'] if x['ref'] == 'p:t:tokCA000001'][0]
ok(sorted(ca['recorded']) == ['board', 'schedule'], 'the queue says what was recorded')
r = q("select public.lc150_mark('p:t:tokCA000001', 'schedule', false)", OWN)
ok(r['formats'] == ['board'], 'undo one format')
ok(q("select public.lc150_mark('p:x', 'nope', true)", OWN).get('error') == 'bad_input', 'a strange format is refused')

# history
h = q("select public.lc150_history('p:t:tokCA000001')", OWN)
ok(h.get('ok') and len(h['items']) == 2 and h['items'][0]['plan']['wps'][0]['k'] == 'M', 'the history, oldest first')

# ================= 5. who may call what =================
for f in ['lc150_queue()', "lc150_mark('p:t:x', 'schedule', true)", "lc150_history('p:t:x')"]:
    ok('_error' in q("select public." + f, U1), 'a member cannot run ' + f)
    ok('_error' in q("select public." + f, None, 'anon'), 'a guest cannot run ' + f)
ok(PG("select count(*) from information_schema.role_table_grants where table_name in ('lc150_plans', 'lc150_recorded') and grantee in ('anon', 'authenticated')") in ('0', 0), 'no table grants')

G = g['g']
print('\n%d passed, %d failed' % (G['P'], G['F']))
raise SystemExit(1 if G['F'] else 0)
