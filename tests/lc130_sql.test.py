#!/usr/bin/env python3
"""PostgreSQL test for sql/20261209110000_lc130_kids_rewards_reports.sql (LC130, 9.95.0), on top of the LC125 Kids SQL.
Reward time: the device's minutes per day are kept (never more than the parent's cap, never less than the server knew, 70 days),
the apps are cleaned; the parent can only log minutes that were earned; the snapshots give "new in this period"; daily / weekly /
monthly reports follow the parent's switches and their own periods; the helpers are not callable by members.
Run: python3 tests/lc130_sql.test.py (needs a local PostgreSQL 16)."""
import os, subprocess, json, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc125_sql.test.py')).read()
exec(src[src.index('ROOT = '):src.index('def psql')])
SQL130 = open(os.path.join(ROOT, 'sql', '20261209110000_lc130_kids_rewards_reports.sql')).read()
DB = 'lc130'
def psql(args, text): return subprocess.run(['su', 'postgres', '-c', 'psql ' + args], input=text, capture_output=True, text=True)
subprocess.run(['pg_ctlcluster', '16', 'main', 'start'], capture_output=True)
psql('-q -c "drop database if exists %s" -c "create database %s"' % (DB, DB), '')
for name, text in (('setup', SETUP), ('lc125', SQL), ('lc130', SQL130), ('lc130 again', SQL130)):
    r = psql('-q -d %s -v ON_ERROR_STOP=1' % DB, text); assert r.returncode == 0, name + ': ' + r.stderr
P = 0; F = 0
def ok(c, m):
    global P, F
    c = bool(c); P += c; F += (not c); print(('PASS ' if c else 'FAIL ') + m)
def q(sql, uid=None, role='authenticated'):
    pre = ("set role %s; select set_config('test.uid','%s',false);" % (role, uid)) if uid else ''
    r = psql('-q -t -A -d %s -v ON_ERROR_STOP=1' % DB, pre + sql)
    if r.returncode: return {'_error': r.stderr.strip()}
    out = [l for l in r.stdout.strip().split('\n') if l.strip() and l.strip() != 'SET' and l.strip() != (uid or '')]
    v = out[-1] if out else ''
    try: return json.loads(v)
    except Exception: return v
J = lambda o: json.dumps(o).replace("'", "''")
PG = lambda s: q(s)
today = datetime.date.today().isoformat(); old = (datetime.date.today() - datetime.timedelta(days=90)).isoformat(); y = (datetime.date.today() - datetime.timedelta(days=1)).isoformat()

ok('_error' in q("select public.kids_save('{}'::jsonb, 0)", None, 'anon') or q("select public.kids_save('{}'::jsonb, 0)").get('error') == 'sign_in', 'kids_save needs a session')
r = q("select public.kids_save('%s'::jsonb, 5)" % J({'done': ['r-board'], 'puzzles': 4, 'lang': 'nl', 'rew': {'on': True, 'cap': 60, 'per_lesson': 15, 'per_puzzle': 3, 'apps': ['TikTok', '<b>YouTube</b>'], 'earned': {today: 999, y: 30, old: 40, 'bad': 5}}}), U1)
ok(r.get('ok') and r['rew']['earned'] == {today: 60, y: 30} and r['rew']['apps'] == ['TikTok', 'bYouTube/b'] and r['given'] == 0, 'the minutes per day are capped at 60, old and bad days dropped, the apps cleaned: ' + json.dumps(r.get('rew')))
r = q("select public.kids_save('%s'::jsonb, 0)" % J({'rew': {'earned': {today: 10, y: 45}}}), U1)
ok(r['rew']['earned'] == {today: 60, y: 45}, 'never less than the server knew, more when the device earned more')
ok(PG("select lang from public.kids_progress where user_id = '%s'" % U1) == 'nl', 'the language is kept for the mails')
ok(q("select public.kids_reward_give(200, 'TikTok', 'family_link')", U1).get('error') == 'not_earned', 'more than earned (105) cannot be logged')
g = q("select public.kids_reward_give(30, 'TikTok', 'family_link')", U1)
ok(g.get('ok') and g['left'] == 75, 'the parent logs 30 minutes given through Family Link: 75 left')
ok(q("select public.kids_reward_give(0, '', 'x')", U1).get('error') == 'mins', 'zero minutes is refused')
ok(q("select public.kids_rew_state()", U1)['given'] == 30 and len(q("select public.kids_reward_log()", U1)['log']) == 1, 'the state and the log show it')
c = q("select public.kids_parent_cfg('%s'::jsonb)" % J({'report': {'daily': True, 'weekly': False, 'monthly': True}, 'rew': {'cap': 500, 'per_lesson': 20, 'earned': {today: 999}}}), U1)
ok(c.get('ok') and c['report'] == {'daily': True, 'weekly': False, 'monthly': True} and c['rew']['cap'] == 240 and c['rew']['per_lesson'] == 20 and c['rew']['earned'][today] == 60, 'the parent sets the reports and the rules (cap clamped to 240, the settings cannot add earned minutes)')
# snapshots + reports
PG("update public.kids_progress set snaps = snaps || jsonb_build_object(to_char(current_date - 8, 'YYYY-MM-DD'), jsonb_build_object('done', 0, 'puzzles', 0, 'games', 0)), minutes = minutes || jsonb_build_object(to_char(current_date - 3, 'YYYY-MM-DD'), 20) where user_id = '%s'" % U1)
q("select public.kids_save('%s'::jsonb, 0)" % J({'done': ['r-board', 'r-rook'], 'puzzles': 9, 'bot': {'level': 200, 'games': [{'lv': 100, 'res': 'win', 'at': 'x'}], 'total': 1}}), U1)
d = PG("select public._kids_report('%s'::uuid, 'daily')" % U1)
w = PG("select public._kids_report('%s'::uuid, 'weekly')" % U1)
ok(d['days_window'] == 1 and d['minutes'] == 5 and w['minutes'] == 25 and w['done_new'] == 2 and w['puzzles_new'] == 9 and w['games'] == 1 and w['wins'] == 1 and w['reward_given'] == 30 and w['lang'] == 'nl',
   'a report counts its own window (today 5 min, the week 25 min) and what is new since the snapshot before it: ' + json.dumps({k: w[k] for k in ('minutes', 'done_new', 'puzzles_new', 'games', 'reward_earned', 'reward_given')}))
due = lambda k: PG("select coalesce(json_agg(u), '[]') from public._kids_report_due('%s') u" % k)
ok(due('daily') == [U1] and due('weekly') == [] and due('monthly') == [U1], 'due follows the switches: daily and monthly on, weekly off')
PG("select public._kids_report_done('%s'::uuid, 'daily', 'sent', null)" % U1)
ok(due('daily') == [] and PG("select count(*) from public.kids_mail_log where kind = 'daily'") == 1, 'a daily report once a day, logged')
ok('_error' in q("select public._kids_report('%s'::uuid, 'daily')" % U1, U1), 'members cannot call the report helpers')
ok('_error' in q("select count(*) from public.kids_rew_log", U1), 'members cannot read the reward table')
print('lc130_sql: %d passed, %d failed' % (P, F))
raise SystemExit(1 if F else 0)
