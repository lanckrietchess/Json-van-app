#!/usr/bin/env python3
"""PostgreSQL test for sql/20261216100000_lc143_testers.sql (LC143, 9.109.0), on the SQL chain of tests/lc141_sql.test.py.
Testers: _lc139_admin_email() counts a tester; lc143_tester_me marks a tester's device (lc94_excluded) and wipes its funnel rows, a member
gets tester:false and nothing changes; lc143_tester_device (anon, ?test=1) marks a device; lc143_purge removes the DM threads, app-link
leads, funnel records, consent and feedback of tester devices / e-mails once they are 6 hours old (a running test keeps working), and
leaves real people alone; internal functions are not callable. Run: python3 tests/lc143_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc132_sql.test.py')).read()
setup = src[:src.index('# ---------- style and default openers ----------')].replace("DB = 'lc132'", "DB = 'lc143'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc132_sql.test.py'), '__name__': 'lc143'}
exec(compile(setup, 'lc132-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, PART, U1, U2, WS = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'PART', 'U1', 'U2', 'WS'])
apply('lc133', S('20261210100000_lc133_meta_messenger_tags.sql'))
apply('lc134', S('20261210200000_lc134_outbound_queue.sql'))
apply('paying stub', """create or replace function public._lc100_paying(p_email text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.licenses where lower(email) = lower(p_email) and tier >= 2 and not revoked) $$;
alter table public.lc45_payment_events add column if not exists tier text, add column if not exists product text, add column if not exists session_id text,
  add column if not exists kind text, add column if not exists subscription_id text, add column if not exists updated_at timestamptz;
create table if not exists public.lc36_token_credits (id bigserial primary key, email text, tokens int, pack text, amount_cents int, session_id text, created_at timestamptz default now(), claimed_at timestamptz, claimed_owner text);
create table if not exists public.lc70_grants (email text, item_id text, source text, ref text, tokens int, amount_cents int, created_at timestamptz default now());""")
apply('lc135', S('20261210300000_lc135_dm_tour_checkin.sql'))
apply('lc136', S('20261210400000_lc136_onboarding_links.sql'))
apply('lc137', S('20261210500000_lc137_funnel_dashboard.sql'))
apply('lc138', S('20261210600000_lc138_plan_offer_flow.sql'))
apply('lc94', S('20261118100000_lc94_funnel.sql'))
apply('lc94 excluded', "create table if not exists public.lc94_excluded (aid text primary key, why text not null default 'owner', at timestamptz not null default now());")
apply('lc139', S('20261211100000_lc139_leak_sealer.sql'))
apply('lc140', S('20261213100000_lc140_dm_first.sql'))
apply('lc140 again', S('20261213100000_lc140_dm_first.sql'))

apply('lc141', S('20261213200000_lc141_content_consent_feedback.sql'))
apply('lc141 again', S('20261213200000_lc141_content_consent_feedback.sql'))
T1 = '00000000-0000-0000-0000-0000000000a3'
PG("insert into auth.users(id, email) values ('%s', 'tester@x.be')" % T1)
apply('lc143', S('20261216100000_lc143_testers.sql'))
apply('lc143 again', S('20261216100000_lc143_testers.sql'))
PG("insert into public.lc143_testers(email, note) values ('tester@x.be', 'test')")
DT, DR, DL = 'd-tester0000001', 'd-realperson001', 'd-testlink00001'
ok(PG("select public._lc139_admin_email('tester@x.be')") in (True, 't', 'true'), 'a tester counts as the owner for the data')
ok(PG("select public._lc139_admin_email('anna@x.be')") in (False, 'f', 'false'), 'a member does not')
# funnel rows of both devices
PG("insert into public.lc94_funnel(aid, step) values ('%s', 'landing'), ('%s', 'landing')" % (DT, DR))
r = q("select public.lc143_tester_me('%s')" % DT, T1)
ok(r.get('tester') is True, 'a tester signed in is recognised: ' + json.dumps(r))
ok(str(PG("select count(*) from public.lc94_excluded where aid = '%s'" % DT)) == '1', 'the device is kept out of the data')
ok(str(PG("select count(*) from public.lc94_funnel where aid = '%s'" % DT)) == '0', 'its funnel rows are gone')
r = q("select public.lc143_tester_me('%s')" % DR, U1)
ok(r.get('tester') is False and str(PG("select count(*) from public.lc94_excluded where aid = '%s'" % DR)) == '0', 'a member is not a tester and nothing changes')
ok(str(PG("select count(*) from public.lc94_funnel where aid = '%s'" % DR)) == '1', 'a real person keeps their funnel row')
ok(q("select public.lc143_tester_device('%s')" % DL, None, 'anon').get('ok') is True, '?test=1 marks a device without a sign-in')
ok(q("select public.lc143_tester_device('bad id!')", None, 'anon').get('error') == 'bad_device', 'a bad device id is refused')
# DM threads: a tester's (old), a tester's (running), a real person's (old)
PG("""insert into public.lc126_invites(token, kind, opened_device, created_at, opened_at) values
  ('tokTESTOLD01', 'general', '%s', now() - interval '8 hours', now() - interval '8 hours'),
  ('tokTESTNOW01', 'general', '%s', now() - interval '1 hour', now() - interval '1 hour'),
  ('tokREALOLD01', 'general', '%s', now() - interval '8 hours', now() - interval '8 hours')""" % (DT, DL, DR))
PG("insert into public.lc126_invites(token, kind, claimed_email, created_at, opened_at) values ('tokTESTMAIL', 'general', 'tester@x.be', now() - interval '9 hours', now() - interval '9 hours')")
PG("insert into public.lc129_guest(token, from_owner, kind, body) values ('tokTESTOLD01', true, 'welcome', 'hi'), ('tokREALOLD01', true, 'welcome', 'hi')")
PG("insert into public.lc141_consent(device) values ('%s'), ('%s')" % (DT, DR))
r = PG("select public.lc143_purge()")
left = PG("select string_agg(token, ',' order by token) from public.lc126_invites where token like 'tok%%'")
ok(left == 'tokREALOLD01,tokTESTNOW01', 'old tester threads (by device and by e-mail) are gone, a running test and a real person stay: ' + str(left))
ok(str(PG("select count(*) from public.lc129_guest where token = 'tokTESTOLD01'")) == '0' and str(PG("select count(*) from public.lc129_guest where token = 'tokREALOLD01'")) == '1', 'their messages too, not a real person\'s')
ok(str(PG("select count(*) from public.lc141_consent where device = '%s'" % DT)) == '0' and str(PG("select count(*) from public.lc141_consent where device = '%s'" % DR)) == '1', 'consent rows of tester devices go')
ok('_error' in q("select public.lc143_purge()", None, 'anon') and '_error' in q("select public._lc143_wipe_device('x')", None, 'anon') and '_error' in q("select public.lc143_tester_me('%s')" % DT, None, 'anon'), 'internal and signed-in functions are not callable by anon')

print('\n%d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
