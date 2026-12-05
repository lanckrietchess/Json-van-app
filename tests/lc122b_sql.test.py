#!/usr/bin/env python3
"""PostgreSQL test for sql/20261204180000_lc122b_dm_corpus_challenger.sql (9.89.0) on top of the 9.88.0 Social Media Manager SQL.
DM history: an imported thread keeps its real timestamps (lead created at its first message, so today's KPIs are not inflated),
re-importing the same export adds nothing, an API copy of the same message (other id, same text within 2 minutes) is a duplicate,
the step words replay the step reached with stage_hist rows at the real moment, an old silent thread is closed as stalled at its last
message and the step timer leaves it alone, a recent thread stays open, an outcome column is kept, members of another workspace
cannot import, sync jobs are counted. Champion vs Challenger: a proposed challenger is not live (no variant), the launch locks A to
the current champion, a proposed test cannot be started through smm_abtest_save, the winner is refused below the minimum sample and
accepted above it (B becomes the template), stop keeps the champion, Pause / Resume works (9.88.0 bug), a step-script test drafts the
step's A or B when a lead at that step answers and counts sent drafts. Snapshots are readable by the workspace only.
Both files run twice. Run: python3 tests/lc122b_sql.test.py (needs a local PostgreSQL 16)."""
import os, subprocess, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SQL1 = open(os.path.join(ROOT, 'sql', '20261204100000_lc122_social_media_manager.sql')).read()
SQL2 = open(os.path.join(ROOT, 'sql', '20261204180000_lc122b_dm_corpus_challenger.sql')).read()
DB = 'lc122b'
OWN, PART = '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b'
SETUP = """
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end $$;
create schema auth; create table auth.users(id uuid primary key, email text);
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
create schema vault; create table vault.secrets(id uuid primary key default gen_random_uuid(), secret text, name text unique, description text);
create view vault.decrypted_secrets as select id, name, secret as decrypted_secret from vault.secrets;
create or replace function vault.create_secret(s text, n text, d text) returns uuid language sql as $$ insert into vault.secrets(secret,name,description) values (s,n,d) returning id $$;
create or replace function vault.update_secret(i uuid, s text, n text, d text) returns void language sql as $$ update vault.secrets set secret = s where id = i $$;
create table public.admin_users(user_id uuid primary key);
create table public.lc7_members(email text, account_type text, banned boolean);
create table public.lc45_payment_events(id bigserial, source text, status text, created_at timestamptz default now());
create or replace function public._lc26_email() returns text language sql stable as $$ select email from auth.users where id = auth.uid() $$;
grant usage on schema public, auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
insert into auth.users values ('%s','owner@x.be'), ('%s','partner@x.be');
insert into public.admin_users values ('%s');
insert into public.lc7_members values ('partner@x.be','business',false);
""" % (OWN, PART, OWN)
def psql(args, text): return subprocess.run(['su', 'postgres', '-c', 'psql ' + args], input=text, capture_output=True, text=True)
subprocess.run(['pg_ctlcluster', '16', 'main', 'start'], capture_output=True)
psql('-q -c "drop database if exists %s" -c "create database %s"' % (DB, DB), '')
r = psql('-q -v ON_ERROR_STOP=1 -d %s' % DB, SETUP); assert r.returncode == 0, r.stderr
for i in (1, 2):
    for n, s in (('base', SQL1), ('lc122b', SQL2)):
        r = psql('-q -v ON_ERROR_STOP=1 -d %s' % DB, s); assert r.returncode == 0, ('run %d %s' % (i, n), r.stderr[-2000:])
def q(sql, uid=None, role='authenticated'):
    pre = ("set test.uid = '%s'; set role %s;\n" % (uid, role)) if uid else ''
    r = psql('-q -t -A -v ON_ERROR_STOP=1 -d %s' % DB, pre + sql)
    if r.returncode: return 'ERR:' + r.stderr.strip().split('\n')[0]
    return r.stdout.strip()
J = lambda s: json.loads(s)
ok_n = bad_n = 0
def check(name, cond, extra=''):
    global ok_n, bad_n
    if cond: ok_n += 1; print('ok  ', name)
    else: bad_n += 1; print('FAIL', name, extra)
lit = lambda o: "'" + json.dumps(o).replace("'", "''") + "'::jsonb"

WS = J(q('select public.smm_bootstrap()', OWN))['workspaces'][0]['id']
WSP = J(q('select public.smm_bootstrap()', PART))['workspaces'][0]['id']
old = '2026-09-01T10:00:00Z'
T_OLD = {'handle': 'anna.chess', 'name': 'Anna Bell', 'messages': [
  {'dir': 'in', 'at': '2026-09-01T10:00:00Z', 'body': 'hi coach, can you help me?'},
  {'dir': 'out', 'at': '2026-09-01T10:20:00Z', 'body': 'Sure Anna! What is your rating right now?'},
  {'dir': 'in', 'at': '2026-09-01T11:00:00Z', 'body': 'about 1100 on chess.com'},
  {'dir': 'out', 'at': '2026-09-01T11:30:00Z', 'body': 'Nice. What is your goal and what is holding you back?'},
  {'dir': 'in', 'at': '2026-09-01T12:00:00Z', 'body': '1500, I blunder too much. how much is coaching? is it expensive'},
  {'dir': 'out', 'at': '2026-09-01T12:10:00Z', 'body': 'Here is your roadmap: https://x/roadmap'}]}
T_NEW = {'handle': '@bob_1200', 'messages': [
  {'dir': 'out', 'at': '__RECENT1__', 'body': 'Hey Bob, thanks for the follow! What is your rating?'},
  {'dir': 'in', 'at': '__RECENT2__', 'body': '1200'}]}
T_WON = {'handle': 'carl', 'outcome': 'won', 'messages': [{'dir': 'out', 'at': '2026-10-01T09:00:00Z', 'body': 'Hey! What is your rating?'}, {'dir': 'in', 'at': '2026-10-01T09:30:00Z', 'body': 'I just bought the plan, thanks'}]}
rec = q("select to_char(now() - interval '2 hours', 'YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"'), to_char(now() - interval '1 hour', 'YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"')").split('|')
T_NEW['messages'][0]['at'], T_NEW['messages'][1]['at'] = rec[0].strip(), rec[1].strip()
# ---------- import ----------
r = J(q("select public.smm_import_dms('%s', %s, null, '{\"platform\":\"instagram\",\"label\":\"test export\"}')" % (WS, lit([T_OLD, T_NEW, T_WON])), OWN))
check('import: three threads, every message added, three new leads, a job', r['ok'] and r['threads'] == 3 and r['added'] == 10 and r['new_leads'] == 3 and r['job'], r)
JOB = r['job']
r2 = J(q("select public.smm_import_dms('%s', %s, '%s', '{\"done\":true}')" % (WS, lit([T_OLD, T_NEW, T_WON]), JOB), OWN))
check('import again: nothing added, all duplicates', r2['ok'] and r2['added'] == 0 and r2['duplicates'] == 10, r2)
job = J(q("select public.smm_sync_list('%s')" % WS, OWN))
j0 = [x for x in job['jobs'] if x['id'] == JOB][0]
check('the job adds up both batches and is done', j0['status'] == 'done' and j0['added'] == 10 and j0['duplicates'] == 10 and j0['threads'] == 6 and job['stored']['messages'] == 10, j0)
a = J(q("select row_to_json(l) from public.smm_leads l where handle = 'anna.chess'"))
check('lead created at its first message, not today', a['created_at'].startswith('2026-09-01'), a['created_at'])
check('opener = our first message, first reply after it, replies counted', a['opener_at'].startswith('2026-09-01 10:20') or a['opener_at'].startswith('2026-09-01T10:20'), a)
check('the step words replayed: roadmap reached (max step 4)', a['max_stage'] == 4, a['max_stage'])
check('old silent thread closed as stalled, the timer leaves it alone', a['outcome'] == 'stalled' and a['stage'] == 6 and 'no_reply' in a['tags'] and a['timer_for'] is not None, a)
check('intents tagged from their messages (price)', 'price' in a['intents'], a['intents'])
h = q("select string_agg(from_stage || '>' || to_stage || coalesce(':' || outcome, '') || '@' || to_char(at, 'MM-DD HH24:MI'), ' ' order by at) from public.smm_stage_hist where lead_id = '%s'" % a['id'])
check('stage history at the real moments', h.startswith('0>1@09-01 10:20 1>2@09-01 10:20 2>3@09-01 11:30 3>4@09-01 12:10 4>6:stalled'), h)
ms = q("select string_agg(stage::text, ',' order by at) from public.smm_messages where lead_id = '%s'" % a['id'])
check('every message keeps the step it was sent in', ms == '0,0,2,2,3,3', ms)
b = J(q("select row_to_json(l) from public.smm_leads l where handle = 'bob_1200'"))
check('a recent thread stays open (step 2 by "rating"), handle without @', b['outcome'] is None and b['stage'] == 2 and b['source'] == 'dm_import', b)
c = J(q("select row_to_json(l) from public.smm_leads l where handle = 'carl'"))
check('the outcome column is kept (won at the last message)', c['outcome'] == 'won' and c['won_at'] is not None, c)
# API copy of the same message: another id, same text, 40 seconds later -> duplicate
apiT = [{'handle': 'anna.chess', 'ext_id': '17841', 'messages': [{'dir': 'out', 'at': '2026-09-01T10:20:40Z', 'body': 'Sure Anna! What is your rating right now?', 'id': 'mid.api.1'},
  {'dir': 'in', 'at': '2026-09-02T09:00:00Z', 'body': 'sorry, still interested!', 'id': 'mid.api.2'}]}]
r3 = J(q("select public.smm_import_dms('%s', %s)" % (WS, lit(apiT)), OWN))
check('an API copy of a stored message is not doubled, a new one is added', r3['added'] == 1 and r3['duplicates'] == 1, r3)
check('the external id is attached to the existing lead', q("select ext_user_id from public.smm_leads where handle = 'anna.chess'") == '17841')
check('a partner cannot import into the owner workspace', J(q("select public.smm_import_dms('%s', %s)" % (WS, lit([T_NEW])), PART))['error'] == 'not_allowed')
check('too many threads in one call is refused', J(q("select public.smm_import_dms('%s', %s)" % (WS, lit([{'handle': 'x%d' % i, 'messages': []} for i in range(201)])), OWN))['error'] == 'too_many')
check('the 24 h KPIs do not count the old threads as new leads', J(q("select public.smm_kpis('%s', now() - interval '1 day', now())" % WS, OWN))['kpi']['leads'] == 1)
check('the import never runs the step timer on old threads', J(q("select public.smm_tick()"))['ok'] and q("select count(*) from public.smm_drafts where workspace_id = '%s' and kind = 'follow_up'" % WS) == '0')
# ---------- champion vs challenger ----------
q("insert into public.smm_abtests (workspace_id, name, target, a_text, b_text, status, kind, hypothesis, proposed_by) values ('%s', 'Challenger: shorter opener', 'opener', 'old A', 'Hey {first_name}! Quick one: what is your rating?', 'proposed', 'challenger', '{\"why\":\"shorter\"}', 'rules')" % WS)
T = q("select id from public.smm_abtests where workspace_id = '%s' and status = 'proposed'" % WS)
check('a proposed challenger is not live: no variant for a new lead', q("select public._smm_variant('%s', 'opener', null, gen_random_uuid()) is null" % WS) == 't')
check('a proposed challenger cannot be started through smm_abtest_save', J(q("select public.smm_abtest_save('%s', '{\"id\":\"%s\",\"status\":\"running\"}')" % (WS, T), OWN))['error'] == 'status')
check('a partner cannot launch it', J(q("select public.smm_challenger_launch('%s', '%s')" % (WS, T), PART))['error'] == 'not_allowed')
champ = q("select config->>'template' from public.smm_automations where workspace_id = '%s' and kind = 'dm_opener'" % WS)
r = J(q("select public.smm_challenger_launch('%s', '%s', null, '{\"edited\":true}')" % (WS, T), OWN))
t = J(q("select row_to_json(t) from public.smm_abtests t where id = '%s'" % T))
check('launch: running, A locked to the current champion, approved, hypothesis kept', r['ok'] and t['status'] == 'running' and t['a_text'] == champ and t['approved_by'] == OWN and t['hypothesis'].get('why') == 'shorter' and t['hypothesis'].get('edited'), t)
check('now a new lead gets a variant', q("select (public._smm_variant('%s', 'opener', null, gen_random_uuid())->>'variant') in ('A', 'B')" % WS) == 't')
check('launch twice is refused', J(q("select public.smm_challenger_launch('%s', '%s')" % (WS, T), OWN))['error'] == 'not_proposed')
r = J(q("select public.smm_abtest_winner('%s', '%s', 'B')" % (WS, T), OWN))
check('winner refused below the minimum sample', not r['ok'] and r['error'] == 'sample' and r['need'] == 30, r)
q("update public.smm_abtests set min_n = 5 where id = '%s'" % T)
q("insert into public.smm_leads (workspace_id, handle, source, abtest_id, variant, opener_at, first_reply_at, max_stage) select '%s', 'v' || g, 'manual', '%s', case when g %% 2 = 0 then 'A' else 'B' end, now(), case when g %% 2 = 1 then now() end, 1 from generate_series(1, 12) g" % (WS, T))
rep = J(q("select public.smm_abtests_report('%s')" % WS, OWN))
tt = [x for x in rep['tests'] if x['id'] == T][0]
check('report: numbers, effective minimum, champion now, settings', tt['numbers']['A']['sent'] == 6 and tt['numbers']['B']['replied'] == 6 and tt['min_n_eff'] == 5 and tt['champion_now'] == champ and rep['settings']['ab_min_n'] == 30, tt)
r = J(q("select public.smm_abtest_winner('%s', '%s', 'B')" % (WS, T), OWN))
check('winner accepted at the sample, B is the new opener template', r['ok'] and q("select config->>'template' from public.smm_automations where workspace_id = '%s' and kind = 'dm_opener'" % WS) == 'Hey {first_name}! Quick one: what is your rating?', r)
check('the log names the new champion', 'Challenger won' in q("select detail from public.smm_log where workspace_id = '%s' and kind = 'ab' order by at desc, id desc limit 1" % WS))
# stop keeps the champion
q("insert into public.smm_abtests (workspace_id, name, target, a_text, b_text, status, kind) values ('%s', 'Second', 'opener', 'x', 'y', 'proposed', 'challenger')" % WS)
T2 = q("select id from public.smm_abtests where workspace_id = '%s' and name = 'Second'" % WS)
J(q("select public.smm_challenger_launch('%s', '%s', 'A completely new opener?')" % (WS, T2), OWN))
r = J(q("select public.smm_abtest_save('%s', '{\"id\":\"%s\",\"status\":\"paused\"}')" % (WS, T2), OWN))
check('Pause works with only id + status (9.88.0 bug)', r['ok'] and q("select status from public.smm_abtests where id = '%s'" % T2) == 'paused', r)
r = J(q("select public.smm_abtest_save('%s', '{\"id\":\"%s\",\"status\":\"running\"}')" % (WS, T2), OWN))
check('Resume works', r['ok'] and q("select status from public.smm_abtests where id = '%s'" % T2) == 'running', r)
J(q("select public.smm_abtest_save('%s', '{\"id\":\"%s\",\"b_text\":\"sneaky edit\"}')" % (WS, T2), OWN))
check('texts never change once a test runs', q("select b_text from public.smm_abtests where id = '%s'" % T2) == 'A completely new opener?')
r = J(q("select public.smm_abtest_stop('%s', '%s')" % (WS, T2), OWN))
check('stop: done, no winner, the champion stays', r['ok'] and q("select status || '/' || coalesce(winner, '-') from public.smm_abtests where id = '%s'" % T2) == 'done/-' and q("select config->>'template' from public.smm_automations where workspace_id = '%s' and kind = 'dm_opener'" % WS).startswith('Hey {first_name}! Quick one'), r)
q("insert into public.smm_abtests (workspace_id, name, target, a_text, b_text, status, kind) values ('%s', 'Third', 'opener', 'x', 'y', 'proposed', 'challenger')" % WS)
T3 = q("select id from public.smm_abtests where workspace_id = '%s' and name = 'Third'" % WS)
check('reject a proposal', J(q("select public.smm_challenger_reject('%s', '%s')" % (WS, T3), OWN))['ok'] and q("select status from public.smm_abtests where id = '%s'" % T3) == 'rejected')
# step-script test end to end
q("insert into public.smm_abtests (workspace_id, name, target, stage, a_text, b_text, status, kind) values ('%s', 'Step 2', 'stage', 2, 'x', 'Where do you want to be by summer?', 'proposed', 'challenger')" % WS)
T4 = q("select id from public.smm_abtests where workspace_id = '%s' and name = 'Step 2'" % WS)
r = J(q("select public.smm_challenger_launch('%s', '%s')" % (WS, T4), OWN))
check('step test: A locked to step 2 script', r['ok'] and q("select a_text = (select script from public.smm_stages where workspace_id = '%s' and n = 2) from public.smm_abtests where id = '%s'" % (WS, T4)) == 't', r)
L = q("insert into public.smm_leads (workspace_id, handle, source, stage, max_stage, opener_at) values ('%s', 'dora', 'manual', 2, 2, now()) returning id" % WS).split('\n')[0]
q("select public._smm_msg('%s', '%s', 'in', 'I am 1300', 'mid.d1', false, null)" % (WS, L))
d = q("select variant || '|' || abtest_id || '|' || kind from public.smm_drafts where lead_id = '%s' and status = 'pending'" % L)
check('a lead at step 2 that answers gets the step 2 script of its version as a draft', d.split('|')[1] == T4 and d.split('|')[2] == 'reply' and d.split('|')[0] in ('A', 'B'), d)
q("select public._smm_msg('%s', '%s', 'in', 'hello?', 'mid.d2', false, null)" % (WS, L))
check('only once per lead and step', q("select count(*) from public.smm_drafts where lead_id = '%s' and kind = 'reply'" % L) == '1')
did = q("select id from public.smm_drafts where lead_id = '%s' and kind = 'reply'" % L)
J(q("select public.smm_draft_update('%s', '%s', null, 'sent')" % (WS, did), OWN))
nums = J(q("select public._smm_ab_numbers('%s')" % T4))
v = d.split('|')[0]
check('the sent draft counts for its version', nums[v]['sent'] == 1, nums)
# snapshots
q("insert into public.smm_snapshots (workspace_id, days, metrics, insights) values ('%s', 365, '{\"totals\":{\"threads\":3}}', '[{\"text\":\"x\"}]')" % WS)
sl = J(q("select public.smm_snapshot_list('%s')" % WS, OWN))
check('snapshot list: totals and insight count', sl['ok'] and sl['snapshots'][0]['totals']['threads'] == 3 and sl['snapshots'][0]['insights'] == 1, sl)
check('a partner cannot read the owner snapshots', J(q("select public.smm_snapshot_list('%s')" % WS, PART))['error'] == 'not_allowed')
check('members cannot touch the tables or the engine helpers', q("select count(*) from public.smm_snapshots", OWN).startswith('ERR') and q("select public._smm_ingest_thread('%s','instagram','','x','','dm_import','[]','import')" % WS, OWN).startswith('ERR') and q("select public._smm_rebuild(gen_random_uuid())", OWN).startswith('ERR'))
check('A/B settings for editors, clamped', J(q("select public.smm_ab_settings_save('%s', 2, 99, false)" % WS, OWN))['ok'] and J(q("select public.smm_abtests_report('%s')" % WS, OWN))['settings'] == {'ab_min_n': 5, 'ab_min_lift': 50, 'ab_loop': False})
print('lc122b_sql: %d passed, %d failed' % (ok_n, bad_n))
raise SystemExit(1 if bad_n else 0)
