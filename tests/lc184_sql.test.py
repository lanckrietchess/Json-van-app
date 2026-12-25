#!/usr/bin/env python3
"""PostgreSQL test for sql/20261229150000_lc184_workspace_access.sql (LC184, 9.130.0), on the real SQL chain of tests/lc136_sql.test.py.
Who gets the Social Media Manager: a business partner (lc151) and every address the owner gives it to, each in an own workspace with their own name on it.
The owner of the app does not open somebody else's workspace, until that person lets him in, and only for as long as that switch is on. Access can be
stopped and switched on again, nothing is lost. Nobody but the owner sees or changes the list.
Run: python3 tests/lc184_sql.test.py (needs a local PostgreSQL 16)."""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc136_sql.test.py')).read()
g = {'__file__': os.path.join(ROOT, 'tests', 'lc136_sql.test.py'), '__name__': 'lc184'}
exec(compile(src[:src.index('# ---------- 1. the personal link ----------')].replace("DB = 'lc136'", "DB = 'lc184'"), 'lc136-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, PART, U1, U2, WS, WSP = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'PART', 'U1', 'U2', 'WS', 'WSP'])
PG("alter table auth.users add column if not exists last_sign_in_at timestamptz"); PG("alter table auth.users add column if not exists created_at timestamptz default now()")
boot = lambda who: q('select public.smm_bootstrap()', who)
state = lambda who, ws: q("select public.smm_state('%s')" % ws, who)
ok(len(boot(OWN)['workspaces']) >= 2 and state(OWN, WSP).get('ok'), 'before: the owner of the app opens every workspace')
apply('lc183', S('20261229140000_lc183_take_back_and_forget.sql')); apply('lc184', S('20261229150000_lc184_workspace_access.sql')); apply('lc184 again', S('20261229150000_lc184_workspace_access.sql'))
b = boot(OWN)
ok([w['id'] for w in b['workspaces']] == [WS] and b['private'] >= 1 and b['admin'] and b['business'], 'the owner sees his own workspace, and how many are private (%s)' % b['private'])
ok(state(OWN, WS).get('role') == 'owner' and state(OWN, WSP).get('error') == 'not_allowed', 'his own opens, a partner’s does not')
ok(all(q("select public.%s" % f, OWN).get('error') == 'not_allowed' for f in ("smm_lead_list('%s', '{}'::jsonb, 10, 0)" % WSP, "smm_inbox('%s', '{}'::jsonb, 10)" % WSP, "smm_settings_save('%s', 'x', '{}'::jsonb)" % WSP)), 'nor the leads, the inbox or the settings in it')
sup = lambda who, ws, on: q("select public.smm_support_access('%s', %s)" % (ws, on), who)
ok(sup(OWN, WSP, 'true').get('error') == 'not_allowed' and sup(U1, WSP, 'true').get('error') == 'not_allowed' and sup(OWN, WS, 'true').get('error') == 'not_allowed', 'nobody lets himself in')
ok(sup(PART, WSP, 'true').get('on') is True and state(OWN, WSP).get('role') == 'owner' and len(boot(OWN)['workspaces']) == 2, 'the partner lets him in: the workspace opens')
ok(sup(PART, WSP, 'false').get('on') is False and state(OWN, WSP).get('error') == 'not_allowed' and state(PART, WSP).get('role') == 'owner', 'and closes the door again; the partner stays')
ok(PG("select count(*) from public.smm_log where workspace_id = '%s' and detail like 'Lanckriet Chess%%'" % WSP) == 2, 'both stand in the partner’s own activity log')

mail = lambda u: PG("select email from auth.users where id = '%s'" % u)
give = lambda who, e, n, on='true': q("select public.smm_access_set('%s', '%s', %s)" % (e, n, on), who)
ppl = lambda: {x['email']: x for x in q('select public.smm_access_list()', OWN)['people']}
ok(boot(U1)['business'] is False and boot(U1)['workspaces'] == [], 'a player has no workspace')
ok(give(U1, mail(U1), 'me').get('error') == 'not_allowed' and q('select public.smm_access_list()', PART).get('error') == 'not_allowed' and give(PART, 'x@y.be', 'x').get('error') == 'not_allowed', 'only the owner of the app gives it')
ok(give(OWN, 'not-an-address', 'x').get('error') == 'email' and give(OWN, '', 'x').get('error') == 'email', 'a wrong address is refused')
r = give(OWN, ' ' + mail(U1).upper() + ' ', 'Chess club Ostend'); ok(r.get('ok') and r['email'] == mail(U1) and r['signed_up'] is True, 'given, capitals and spaces do not matter')
ok(ppl()[mail(U1)]['workspace'] is False and ppl()[mail(U1)]['how'] == 'given', 'the list: signed in before, not opened yet')
b = boot(U1); W1 = b['workspaces'][0]['id']
ok(b['business'] and b['workspaces'][0]['name'] == 'Chess club Ostend' and b['workspaces'][0]['role'] == 'owner' and b['admin'] is False and b['private'] == 0, 'the first visit makes the workspace, with the name on it')
ok(len(boot(U1)['workspaces']) == 1 and PG("select count(*) from public.smm_automations where workspace_id = '%s'" % W1) >= 4, 'once, with the usual starting set')
ok(state(U1, WS).get('error') == 'not_allowed' and state(U1, WSP).get('error') == 'not_allowed' and state(PART, W1).get('error') == 'not_allowed' and state(OWN, W1).get('error') == 'not_allowed', 'nobody sees the other’s')
PG("insert into public.smm_accounts (workspace_id, platform, external_id, username, status) values ('%s', 'instagram', 'ig-1', 'club', 'connected'), ('%s', 'tiktok', '', 'club', 'manual')" % (W1, W1))
ok(ppl()[mail(U1)]['accounts'] == ['instagram'] and ppl()[mail(U1)]['open'] is True, 'the list shows what is connected, nothing more')
ok(give(OWN, 'new@club.be', 'New').get('signed_up') is False and ppl()['new@club.be']['signed_up'] is False, 'an address without an account can have it before the first sign-in')

r = give(OWN, mail(U1), '', 'false'); st = lambda: PG("select string_agg(status || ':' || coalesce(last_error, ''), ',' order by platform) from public.smm_accounts where workspace_id = '%s'" % W1)
ok(r.get('on') is False and boot(U1)['workspaces'] == [] and boot(U1)['business'] is False and state(U1, W1).get('error') == 'not_allowed', 'stopped: the workspace closes')
ok(st() == 'pending:Access is off.,manual:' and ppl()[mail(U1)]['active'] is False and ppl()[mail(U1)]['name'] == 'Chess club Ostend', 'its connected account rests, the rest stays as it was')
give(OWN, mail(U1), '')
ok(boot(U1)['workspaces'][0]['id'] == W1 and st() == 'connected:,manual:', 'on again: the same workspace, connected as before')

if not PG("select count(*) from pg_class where relname = 'lc151_partners'"):
    PG("create table public.lc151_partners (slug text primary key, email text not null unique, name text not null, active boolean not null default true)")
PG("insert into public.lc151_partners (slug, email, name) values ('annas-club', '%s', 'Anna’s chess school')" % mail(U2))
b = boot(U2); ok(b['business'] and b['workspaces'][0]['name'] == 'Anna’s chess school', 'a business partner has it by himself (before: the menu, and no workspace)')
ok(ppl()[mail(U2)]['how'] == 'partner' and ppl()[mail(U2)]['open'] is True, 'and stands in the list as a partner')
give(OWN, mail(U2), '', 'false'); ok(boot(U2)['workspaces'] == [] and ppl()[mail(U2)]['active'] is False and len([x for x in ppl() if x == mail(U2)]) == 1, 'a partner’s access can be stopped by hand too, one line in the list')
give(OWN, mail(OWN), '', 'false'); ok(len(boot(OWN)['workspaces']) == 1 and state(OWN, WS).get('role') == 'owner', 'the owner cannot lock himself out')

free = lambda role, names: int(PG("select count(*) from pg_proc p where p.proname in (%s) and has_function_privilege('%s', p.oid, 'execute')" % (', '.join("'%s'" % x for x in names), role)))
inner = ['_smm_email', '_smm_tool', '_smm_is_business', '_smm_role_of', '_smm_role', '_smm_can']; outer = ['smm_bootstrap', 'smm_support_access', 'smm_access_list', 'smm_access_set']
ok(free('anon', inner + outer) == 0 and free('authenticated', inner) == 0 and free('authenticated', outer) == 4, 'visitors can call none of it')
ok(PG("select count(*) from information_schema.role_table_grants where table_name = 'smm_access' and grantee in ('anon', 'authenticated')") == 0 and PG("select count(*) from pg_class where relname = 'smm_access' and relrowsecurity") == 1, 'the list itself is closed')
print('lc184_sql: %d passed, %d failed' % (g['g']['P'], g['g']['F']))
raise SystemExit(1 if g['g']['F'] else 0)
