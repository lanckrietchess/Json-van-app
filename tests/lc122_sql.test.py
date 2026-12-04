#!/usr/bin/env python3
"""PostgreSQL test for sql/20261204100000_lc122_social_media_manager.sql (9.88.0): the Social Media Manager.
Workspaces are isolated (a partner never reads the owner's leads, a member without a workspace gets nothing), the engine helpers
are not callable by members, messages are deduplicated by the platform id, step words move a lead forward and never back, intents
are tagged, the timer pins a silent lead with a follow-up draft once per sent message and stalls it after the maximum, a reply
un-pins it, the guards (cooldown, daily cap) stop repeats, A/B variants are balanced and the winner becomes the template, the
import skips duplicates, the KPIs and the analysis count, and the AI key goes into the Vault and never comes back to the browser.
The file runs twice. Run: python3 tests/lc122_sql.test.py (needs a local PostgreSQL 16)."""
import os, subprocess, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SQL = open(os.path.join(ROOT, 'sql', '20261204100000_lc122_social_media_manager.sql')).read()
DB = 'lc122'
OWN, PART, MEM = '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000c'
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
insert into auth.users values ('%s','owner@x.be'), ('%s','partner@x.be'), ('%s','member@x.be');
insert into public.admin_users values ('%s');
insert into public.lc7_members values ('partner@x.be','business',false), ('member@x.be','free',false);
insert into public.lc45_payment_events(source, status) values ('dm','done'), ('dm','done'), ('app','done');
""" % (OWN, PART, MEM, OWN)
def psql(args, text): return subprocess.run(['su', 'postgres', '-c', 'psql ' + args], input=text, capture_output=True, text=True)
subprocess.run(['pg_ctlcluster', '16', 'main', 'start'], capture_output=True)
psql('-q -c "drop database if exists %s" -c "create database %s"' % (DB, DB), '')
r = psql('-q -v ON_ERROR_STOP=1 -d %s' % DB, SETUP); assert r.returncode == 0, r.stderr
for i in (1, 2):
    r = psql('-q -v ON_ERROR_STOP=1 -d %s' % DB, SQL); assert r.returncode == 0, ('run %d' % i, r.stderr[-2000:])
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

b = J(q('select public.smm_bootstrap()', OWN)); WS = b['workspaces'][0]['id']
check('owner gets the owner workspace with defaults', b['ok'] and b['admin'] and b['workspaces'][0]['kind'] == 'owner')
st = J(q("select public.smm_state('%s')" % WS, OWN))
check('six steps, six automations, all automations start in test mode', len(st['stages']) == 6 and len(st['automations']) == 6 and not any(a['live'] for k, a in st['automations'].items() if k != 'intent_tag'))
check('the owner sees the capture key', bool(st['workspace']['capture_key']))
bp = J(q('select public.smm_bootstrap()', PART)); WSP = bp['workspaces'][0]['id']
check('a business partner gets an own workspace', bp['ok'] and len(bp['workspaces']) == 1 and bp['workspaces'][0]['kind'] == 'partner' and WSP != WS)
check('a partner cannot read the owner workspace', J(q("select public.smm_state('%s')" % WS, PART))['error'] == 'not_allowed')
bm = J(q('select public.smm_bootstrap()', MEM))
check('a normal member gets no workspace', bm['ok'] and bm['workspaces'] == [] and not bm['business'])
check('anon cannot call the RPCs', q("select public.smm_state('%s')" % WS, MEM, 'anon').startswith('ERR'))
check('members cannot call the engine helpers', q("select public._smm_touch_lead('%s','instagram','1','x','inbound_dm','','')" % WS, OWN).startswith('ERR') and q("select public.smm_tick()", OWN).startswith('ERR'))
check('members cannot read the tables', q('select count(*) from public.smm_leads', OWN).startswith('ERR'))

# --- the engine (as the social function: postgres) ---
L1 = q("select public._smm_touch_lead('%s','instagram','ig-111','Alice_chess','inbound_dm','','')" % WS)
check('same person = same lead (by platform id or handle)', q("select public._smm_touch_lead('%s','instagram','ig-111','','inbound_dm','','')" % WS) == L1 and q("select public._smm_touch_lead('%s','instagram','','@alice_chess','manual','','')" % WS) == L1)
q("update public.smm_automations set enabled = true where workspace_id = '%s' and kind = 'intent_tag'" % WS)
check('an inbound DM is stored once (dedup by mid)', q("select public._smm_msg('%s','%s','in','Hi! how much is the roadmap?','mid.1',false,null)" % (WS, L1)) == 't' and q("select public._smm_msg('%s','%s','in','Hi! how much is the roadmap?','mid.1',false,null)" % (WS, L1)) == 'f')
check('intents tagged from the text', set(J(q("select to_json(intents) from public.smm_leads where id = '%s'" % L1))) >= {'roadmap', 'price'})
q("select public._smm_msg('%s','%s','out','Hey! What is your rating right now?','mid.2',true,null)" % (WS, L1))
check('first sent message = step 1, then rating words = step 2', q("select stage || ',' || max_stage from public.smm_leads where id = '%s'" % L1) == '2,2')
q("select public._smm_msg('%s','%s','out','Here is your roadmap: https://x/#roadmap','mid.3',false,null)" % (WS, L1))
q("select public._smm_msg('%s','%s','out','What is your rating again?','mid.4',false,null)" % (WS, L1))
check('roadmap words = step 4, never back to 2', q("select stage from public.smm_leads where id = '%s'" % L1) == '4')
# --- the timer ---
q("update public.smm_leads set last_out_at = now() - interval '3 days', last_in_at = now() - interval '4 days' where id = '%s'" % L1)
q('select public.smm_tick()')
row = J(q("select row_to_json(x) from (select pinned, pinned_reason, followups, tags from public.smm_leads where id = '%s') x" % L1))
check('timer: silent lead pinned, tagged no_reply, one follow-up', row['pinned'] and 'no_reply' in row['tags'] and row['followups'] == 1 and 'step 4' in row['pinned_reason'], row)
check('timer: a follow-up draft from the step template', q("select count(*) from public.smm_drafts where lead_id = '%s' and kind = 'follow_up' and status = 'pending'" % L1) == '1')
q('select public.smm_tick()')
check('timer: fires once per sent message', q("select followups from public.smm_leads where id = '%s'" % L1) == '1')
q("select public._smm_msg('%s','%s','in','sorry, busy week. not now','mid.5',false,null)" % (WS, L1))
check('a reply un-pins and removes no_reply', q("select pinned::text || ',' || ('no_reply' = any(tags))::text from public.smm_leads where id = '%s'" % L1) == 'false,false')
L2 = q("select public._smm_touch_lead('%s','instagram','ig-222','bob','comment_keyword','post-9','Greek Gift')" % WS)
q("select public._smm_msg('%s','%s','out','Hey Bob, here you go','m.b1',true,null)" % (WS, L2))
for i in range(3):
    q("update public.smm_leads set last_out_at = now() - interval '2 days' - interval '%d minutes' where id = '%s'" % (i, L2))
    q('select public.smm_tick()')
check('timer: stalled after the maximum follow-ups (step 6)', q("select stage || ',' || outcome from public.smm_leads where id = '%s'" % L2) == '6,stalled')
# --- guards ---
q("update public.smm_automations set enabled = true, config = config || '{\"cooldown_hours\":72,\"daily_cap\":2}' where workspace_id = '%s' and kind = 'comment_reply'" % WS)
check('guard: ok the first time', q("select public._smm_guard('%s','comment_reply','%s')" % (WS, L2)) == 'ok')
q("select public._smm_log('%s','sent','%s','x','{\"auto\":\"comment_reply\"}')" % (WS, L2))
check('guard: cooldown for the same person', q("select public._smm_guard('%s','comment_reply','%s')" % (WS, L2)) == 'cooldown')
q("select public._smm_log('%s','sent','%s','x','{\"auto\":\"comment_reply\"}')" % (WS, L1))
check('guard: daily cap', q("select public._smm_guard('%s','comment_reply','%s')" % (WS, q("select public._smm_touch_lead('%s','instagram','ig-333','cara','comment_keyword','','')" % WS))) == 'daily_cap')
check('guard: off when the automation is off', q("select public._smm_guard('%s','dm_opener','%s')" % (WS, L1)) == 'off')
check('event dedup', q("select public._smm_event('%s','instagram','comment','c:1','{}')" % WS) == 't' and q("select public._smm_event('%s','instagram','comment','c:1','{}')" % WS) == 'f')
# --- A/B ---
t = J(q("""select public.smm_abtest_save('%s', '{"name":"Opener test","target":"opener","a_text":"A: hey {first_name}","b_text":"B: yo {first_name}"}')""" % WS, OWN))
check('A/B test saved', t['ok'])
vs = [J(q("select public._smm_variant('%s','opener',null,gen_random_uuid())" % WS))['variant'] for _ in range(60)]
check('A/B: balanced split (60 leads)', 18 <= vs.count('A') <= 42, vs.count('A'))
imp = J(q("""select public.smm_import('%s', '[{"handle":"@dave","event":"follow"},{"handle":"erin","event":"like","topic":"Greek Gift","post":"p1"},{"handle":"dave","event":"follow"},{"handle":"bob","event":"like"}]')""" % WS, OWN))
check('import: new follow / like leads, duplicates skipped', imp['added'] == 2 and imp['skipped_duplicates'] == 2, imp)
dr = J(q("select public.smm_draft_list('%s','pending')" % WS, OWN))['drafts']
op = [d for d in dr if d['kind'] == 'opener']
check('import: opener drafts carry an A/B variant and the topic', len(op) == 2 and all(d['variant'] in ('A', 'B') for d in op) and any('erin' == d['lead']['handle'] and d['lead']['source_topic'] == 'Greek Gift' for d in op))
check('the partner sees none of these drafts', J(q("select public.smm_draft_list('%s','pending')" % WSP, PART))['drafts'] == [])
for d in op:
    check('draft sent by hand -> message out, step 1', J(q("select public.smm_draft_update('%s','%s',null,'sent')" % (WS, d['id']), OWN))['ok'])
rep = J(q("select public.smm_abtests_report('%s')" % WS, OWN))['tests'][0]['numbers']
check('A/B numbers count the sent openers', rep['A']['sent'] + rep['B']['sent'] == 2, rep)
check('A/B winner promoted to the opener template', J(q("select public.smm_abtest_winner('%s','%s','B')" % (WS, t['id']), OWN))['ok'] and q("select config->>'template' from public.smm_automations where workspace_id = '%s' and kind = 'dm_opener'" % WS) == 'B: yo {first_name}')
# --- manual lead, stage override, KPIs, analysis, log ---
nl = J(q("""select public.smm_lead_save('%s', '{"handle":"frank","source":"manual","notes":"met at club"}')""" % WS, OWN))
check('manual lead + won by hand', nl['ok'] and J(q("""select public.smm_lead_save('%s', '{"id":"%s","stage":6,"outcome":"won"}')""" % (WS, nl['id']), OWN))['ok'] and q("select outcome from public.smm_leads where id = '%s'" % nl['id']) == 'won')
check('a viewer-less member cannot save a lead in the owner workspace', J(q("""select public.smm_lead_save('%s', '{"handle":"zz"}')""" % WS, PART))['error'] == 'not_allowed')
k = J(q("select public.smm_kpis('%s', now() - interval '30 days', now() + interval '1 minute')" % WS, OWN))['kpi']
check('KPIs: leads by source, openers, reply rate, won, roadmaps, purchases (owner)', k['leads'] >= 6 and k['leads_by_source'].get('follow_draft') == 1 and k['openers'] >= 3 and k['reply_rate'] is not None and k['won'] == 1 and k['roadmaps'] >= 1 and k['purchases'] == 2, k)
check('KPIs: response time and top topics', k['response_minutes'] is not None and any(x['topic'] == 'Greek Gift' for x in k['top_topics']))
check('goals saved', J(q("""select public.smm_goals_save('%s', '[{"period":"week","metric":"leads","target":20},{"period":"month","metric":"won","target":4}]')""" % WS, OWN))['ok'] and len(J(q("select public.smm_state('%s')" % WS, OWN))['goals']) == 2)
an = J(q("select public.smm_analysis('%s', 60)" % WS, OWN))
check('analysis: funnel per step, objections found (price, time)', len(an['funnel']) == 5 and an['funnel'][0]['reached'] >= 3 and an['objections'].get('price') == 1 and an['objections'].get('time') == 1, an['objections'])
lg = J(q("select public.smm_log_list('%s', null, 500)" % WS, OWN))
check('activity log + 24 h digest (trigger, stage, pin, draft, sent)', all(lg['digest'].get(x) for x in ('trigger', 'stage', 'pin', 'draft', 'sent')), lg['digest'])
# --- AI key in the vault ---
check('AI key: bad format refused', J(q("select public.smm_ai_save('%s','anthropic','claude-x','short')" % WS, OWN))['error'] == 'key_format')
check('AI key saved in the vault', J(q("select public.smm_ai_save('%s','anthropic','claude-x','sk-ant-api03-ABCDEFGHIJKLMNOPQRSTUVWX1234')" % WS, OWN))['ok'] and q("select count(*) from vault.secrets where name = 'smm_ai_%s'" % WS) == '1')
ai = J(q("select public.smm_state('%s')" % WS, OWN))['ai']
check('the browser only sees the hint, never the key', ai['key_hint'] == '••••1234' and ai['has_key'] and 'ABCDEF' not in json.dumps(J(q("select public.smm_state('%s')" % WS, OWN))))
check('a partner cannot set the owner key', J(q("select public.smm_ai_save('%s','openai','m','sk-proj-ABCDEFGHIJKLMNOPQRSTUVWX9999')" % WS, PART))['error'] == 'not_allowed')
check('AI key deleted from the vault', J(q("select public.smm_ai_delete('%s')" % WS, OWN))['ok'] and q("select count(*) from vault.secrets") == '0')
print('lc122_sql: %d passed, %d failed' % (ok_n, bad_n))
raise SystemExit(1 if bad_n else 0)
