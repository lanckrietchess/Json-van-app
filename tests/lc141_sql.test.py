#!/usr/bin/env python3
"""PostgreSQL test for sql/20261213200000_lc141_content_consent_feedback.sql (LC141, 9.106.0), on the SQL chain of tests/lc140_sql.test.py.
The content permission per device (defaults, partial changes keep the rest, bad devices refused), feedback (empty refused, 5 a day),
the thank-you message (once per person after the sale step, held while someone just wrote), the owner's report and settings (owner only,
no "lifetime", safe links), internal functions not callable. Run: python3 tests/lc141_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc132_sql.test.py')).read()
setup = src[:src.index('# ---------- style and default openers ----------')].replace("DB = 'lc132'", "DB = 'lc141'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc132_sql.test.py'), '__name__': 'lc141'}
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
D1, D2 = 'd-dev1aaaaaaaaaa', 'd-dev2bbbbbbbbbb'
# ================= 1. consent =================
ok(q("select public.lc141_consent_get('%s')" % D1, None, 'anon') == {'ok': True, 'saved': False}, 'nothing saved yet')
r = q("""select public.lc141_consent_set('%s', null, '{"changed": false}')""" % D1, None, 'anon')
ok(r.get('ok') and r['master'] and not r['username'] and not r['dm_name'] and r['game'] and r['conversation'] and r['feedback'] and not r['changed'],
   'the defaults: on, username off, DM name off, games / conversation / feedback on: ' + json.dumps(r))
r = q("""select public.lc141_consent_set('%s', null, '{"username": true}')""" % D1, None, 'anon')
ok(r['username'] and r['game'] and r['changed'], 'one part changed, the rest kept, marked as the person\'s choice')
g2 = q("select public.lc141_consent_get('%s')" % D1, None, 'anon')
ok(g2.get('saved') and g2['username'], 'read back')
ok(q("select public.lc141_consent_set('bad id!', null, '{}')", None, 'anon').get('error') == 'bad_device', 'a bad device is refused')
ok(q("""select public.lc141_consent_set('%s', null, '{"game": "maybe"}')""" % D2, None, 'anon').get('error') == 'bad_input', 'a bad value is refused')
# ================= 2. feedback =================
ok(q("""select public.lc141_feedback_add('%s', null, '{"improve": "  "}')""" % D1, None, 'anon').get('error') == 'empty', 'empty feedback is refused')
for i in range(5): q("""select public.lc141_feedback_add('%s', null, '{"praise": "great %d", "rating": "5"}')""" % (D1, i), None, 'anon')
ok(str(PG("select count(*) from public.lc141_feedback where device = '%s' and rating = 5" % D1)) == '5', 'feedback is stored with the rating')
ok(q("""select public.lc141_feedback_add('%s', null, '{"praise": "one more"}')""" % D1, None, 'anon').get('error') == 'rate', 'at most 5 a day per device')
# ================= 3. the thank-you message =================
PG("insert into public.lc126_invites(token, name, offer_seen_at) values ('tokTHANKS01', 'Anna B', now() - interval '25 hours'), ('tokTHANKS02', 'Bo', now() - interval '1 hour')")
PG("update public.lc126_invites set choice_at = now() - interval '20 minutes' where token = 'tokTHANKS02'")
PG("insert into public.lc126_invites(token, name, offer_seen_at, pro_click_at) values ('tokTHANKS03', 'Cy', now() - interval '1 hour', now() - interval '30 minutes')")
PG("insert into public.lc129_guest(token, from_owner, kind, body) values ('tokTHANKS03', false, 'chat', 'hi')")
PG("insert into public.lc126_invites(token, name, offer_seen_at) values ('tokTHANKS04', 'Di', now() - interval '2 hours')")
n = str(PG("select public.lc141_tick()"))
ok(n == '2', 'sent to the two who are done (offer 24 h ago, a choice 20 minutes ago), held while someone just wrote, not before the sale step: ' + n)
ok(PG("select body from public.lc129_guest where token = 'tokTHANKS01' and kind = 'thanks'").startswith('Thank you for being here, Anna.'), 'the text with the first name')
ok(PG("select cta ->> 'href' from public.lc129_guest where token = 'tokTHANKS01' and kind = 'thanks'") == '#feedback', 'the button goes to #feedback')
ok(str(PG("select public.lc141_tick()")) == '0', 'never twice')
# ================= 4. owner =================
a = q("select public.lc141_admin(30)", OWN)
ok(a.get('ok') and a['totals']['people'] >= 1 and a['thanks_sent'] == 2 and len(a['feedback']) == 5, 'the owner report: ' + json.dumps({k: a.get(k) for k in ('totals', 'thanks_sent')}))
ok('_error' in q("select public.lc141_admin(30)", U1) and '_error' in q("select public.lc141_admin(30)", None, 'anon'), 'members and anon cannot read the report')
ok(q("""select public.lc141_cfg_save('{"thanks_body": "Thanks for a lifetime of chess with me here today"}')""", OWN).get('error') == 'bad_text', 'no "lifetime"')
bl = q("""select public.lc141_cfg_save('{"thanks_href": "javascript:alert(1)"}')""", OWN); ok(bl.get('error') == 'bad_link', 'only safe links: ' + json.dumps(bl))
sv = q("""select public.lc141_cfg_save('{"thanks_label": "Tell me", "on": false}')""", OWN)
ok(sv.get('ok') and sv['cfg']['thanks_label'] == 'Tell me' and sv['cfg']['on'] is False, 'the owner saves')
ok('_error' in q("select public.lc141_tick()", None, 'anon') and '_error' in q("select public._lc141_cfg()", None, 'anon'), 'the tick and the settings are not callable by anon')

print('\n%d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
