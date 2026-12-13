#!/usr/bin/env python3
"""PostgreSQL test for sql/20261213100000_lc140_dm_first.sql (LC140, 9.105.0), on the real SQL chain of tests/lc139_sql.test.py
(lc122 ... lc139) plus the real lc94 funnel table.
Settings: the public switches (anon), only the owner saves, only known values; the new funnel steps are kept and an unknown one is
ignored; the report per road (devices that got the app or the landing page first, and how far they came), owner only, the owner's own
devices left out; the DM texts are Kyenzo's words of 13 Dec and a saved text of his still wins; a Payment Link bought on a device is
moved to the account that signs in on that device (licence, book, tokens), once, never when the paid e-mail has an account, never for
another device, never for anon; the internal move is not callable. Run: python3 tests/lc140_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc132_sql.test.py')).read()
setup = src[:src.index('# ---------- style and default openers ----------')].replace("DB = 'lc132'", "DB = 'lc140'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc132_sql.test.py'), '__name__': 'lc140'}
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

# ================= 1. settings =================
c = q("select public.lc140_cfg_public()", None, 'anon')
ok(c == {'ok': True, 'on': True, 'entry': 'app', 'gate': 'smart'}, 'the public switches: on, links straight into the app, the smart install step: ' + json.dumps(c))
sv = q("""select public.lc140_cfg_save('{"entry": "split", "gate": "hard", "on": true}')""", OWN)
ok(sv.get('ok') and sv['cfg']['entry'] == 'split' and sv['cfg']['gate'] == 'hard', 'the owner saves the road and the install step: ' + json.dumps(sv))
ok(q("""select public.lc140_cfg_save('{"entry": "everywhere"}')""", OWN).get('error') == 'entry'
   and q("""select public.lc140_cfg_save('{"gate": "maybe"}')""", OWN).get('error') == 'gate', 'only known values are saved')
ok('_error' in q("select public.lc140_cfg_save('{\"on\": false}')", U1) and '_error' in q("select public.lc140_cfg_save('{\"on\": false}')", None, 'anon'), 'members and anon cannot change the settings')
ok(q("select public.lc140_cfg_public()", None, 'anon').get('entry') == 'split', 'the public read follows the saved setting')
q("""select public.lc140_cfg_save('{"entry": "app", "gate": "smart"}')""", OWN)

# ================= 2. funnel steps and the report per road =================
A, B, C, X = 'devA-aaaaaaaa', 'devB-bbbbbbbb', 'devC-cccccccc', 'devX-xxxxxxxx'
for aid, steps in [(A, ['arm_app', 'dm_open', 'dm_claim', 'first_review_done', 'gate_seen', 'gate_install', 'app_tour_done', 'plan_seen']),
                   (B, ['arm_landing', 'landing', 'install', 'dm_open']), (C, ['arm_app', 'dm_open', 'made_up']), (X, ['arm_app', 'dm_open', 'dm_claim'])]:
    for st in steps: q("select public.lc94_step('%s', '%s', 'ig')" % (aid, st), None, 'anon')
kept = PG("select coalesce(json_agg(step order by step), '[]') from public.lc94_funnel where aid = '%s'" % A)
ok(set(['arm_app', 'dm_open', 'dm_claim', 'gate_seen', 'gate_install', 'app_tour_done', 'plan_seen']) <= set(kept), 'the new steps are kept: ' + json.dumps(kept))
ok(PG("select count(*) from public.lc94_funnel where step = 'made_up'") == 0, 'an unknown step is ignored')
PG("insert into public.lc94_excluded(aid) values ('%s')" % X)
rep = q("select public.lc140_entry_report(30)", OWN)
ok(rep.get('ok') and rep['arms'] == {'app': 2, 'landing': 1}, 'the report counts the devices per road, without the owner\'s device: ' + json.dumps(rep.get('arms')))
ok(rep['steps']['app'].get('dm_claim') == 1 and rep['steps']['app'].get('dm_open') == 2 and rep['steps']['landing'].get('install') == 1,
   'and how far each road came: ' + json.dumps(rep['steps']))
ok('_error' in q("select public.lc140_entry_report(30)", U1) and '_error' in q("select public.lc140_entry_report(30)", None, 'anon'), 'only the owner reads the report')

# ================= 3. the DM texts =================
w = PG("select public._lc129_cfg() ->> 'welcome_body'")
ok(w.startswith('So happy that you made it!') and 'Chess.com or Lichess account' in w, 'the welcome asks for the Chess.com / Lichess account: ' + w)
c8 = PG("select public._lc138_cfg()")
ok('last 100 games' in c8['wait_body'] and 'app tour' in c8['wait_body'], 'the message after the review: the 100 games and the app tour')
ok('MSPC System page' in c8['plan_body'] and 'keeps updating' in c8['plan_body'], 'the schedule message says where it always is')
ok(c8['offer_body'].startswith('Knowing everything about you, I would highly recommend you to upgrade to Pro.') and 'less than €4 a week' in c8['offer_body'], 'the Pro offer in Kyenzo\'s words')
ok(not any(x in json.dumps(c8).lower() for x in ['lifetime', 'for life', 'forever']), 'never "lifetime"')
PG("""insert into public.lc129_cfg(id, settings) values (1, '{"welcome_body": "My own hello", "lc138": {"offer_body": "My own offer"}}'::jsonb)
      on conflict (id) do update set settings = excluded.settings""")
ok(PG("select public._lc129_cfg() ->> 'welcome_body'") == 'My own hello' and PG("select public._lc138_cfg() ->> 'offer_body'") == 'My own offer', 'a text Kyenzo saved himself still wins')
PG("update public.lc129_cfg set settings = '{}'::jsonb where id = 1")

# ================= 4. a purchase made on this device follows the account =================
U3, U4 = '00000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-0000000000a4'
PG("insert into auth.users(id, email) values ('%s', 'nina.google@x.be'), ('%s', 'tom@x.be')" % (U3, U4))
D1, D2 = 'd-ninadevice12345', 'd-otherdevice9876'
PG("""insert into public.lc45_payment_events(session_id, kind, product, tier, email, amount_cents, status, source, subscription_id, device) values
  ('cs_pro_1', 'plan', 'pro_yearly', 'pro', 'nina.paid@x.be', 19950, 'done', 'app', 'sub_1', '%(D1)s'),
  ('cs_book_1', 'pack', 'item:blueprint-2000', 'ebook', 'nina.paid@x.be', 999, 'done', 'app', null, '%(D1)s'),
  ('cs_fail_1', 'plan', 'pro_yearly', 'pro', 'nina.paid@x.be', 19950, 'needs_attention', 'app', 'sub_9', '%(D1)s'),
  ('cs_tom_1', 'pack', 'item:blueprint-2000', 'ebook', 'tom@x.be', 999, 'done', 'app', null, '%(D1)s'),
  ('cs_other_1', 'pack', 'item:blueprint-2000', 'ebook', 'other.paid@x.be', 999, 'done', 'app', null, '%(D2)s')""" % dict(D1=D1, D2=D2))
PG("""insert into public.licenses(email, tier, source, kind, flags) values ('nina.paid@x.be', 2, 'payment_link', 'membership', '{"session": "cs_pro_1", "sub": "sub_1"}')""")
PG("insert into public.lc70_grants(email, item_id, source, ref, amount_cents) values ('nina.paid@x.be', 'blueprint-2000', 'stripe', 'cs_book_1', 999)")
PG("insert into public.lc36_token_credits(email, tokens, pack, amount_cents, session_id) values ('nina.paid@x.be', 7000, 'vip_year', 0, 'cs_pro_1:vip')")
ok(q("select public.lc140_claim_device('%s')" % D1, None, 'anon').get('_error') is not None, 'anon cannot claim')
ok(q("select public.lc140_claim_device('bad device!')", U3).get('error') == 'device', 'a bad device id is refused')
r = q("select public.lc140_claim_device('%s')" % D1, U3)
ok(r.get('ok') and r.get('moved') == 2 and sorted(r.get('what')) == ['ebook', 'pro'], 'the Pro licence and the book bought on this device move to the signed-in account: ' + json.dumps(r))
ok(PG("select email from public.licenses where flags ->> 'session' = 'cs_pro_1'") == 'nina.google@x.be'
   and PG("select flags ->> 'moved_from' from public.licenses where flags ->> 'session' = 'cs_pro_1'") == 'nina.paid@x.be', 'the licence is on the new e-mail, with where it came from')
ok(PG("select email from public.lc70_grants where ref = 'cs_book_1'") == 'nina.google@x.be', 'the book too')
ok(PG("select email from public.lc36_token_credits where session_id = 'cs_pro_1:vip'") == 'nina.google@x.be', 'and the unclaimed tokens of the purchase')
ok(PG("select claimed_from from public.lc45_payment_events where session_id = 'cs_pro_1'") == 'nina.paid@x.be', 'the event keeps the e-mail it was paid with')
ok(PG("select email from public.lc45_payment_events where session_id = 'cs_tom_1'") == 'tom@x.be', 'a purchase whose e-mail already has an account stays there')
ok(PG("select email from public.lc45_payment_events where session_id = 'cs_fail_1'") == 'nina.paid@x.be', 'a purchase that was not fulfilled is not moved')
ok(PG("select email from public.lc45_payment_events where session_id = 'cs_other_1'") == 'other.paid@x.be', 'a purchase of another device is not touched')
ok(q("select public.lc140_claim_device('%s')" % D1, U4).get('moved') == 0, 'the same purchase never moves twice')
ok('_error' in q("select public._lc140_move('cs_other_1', 'tom@x.be')", U4) and '_error' in q("select public._lc140_move('cs_other_1', 'tom@x.be')", None, 'anon'),
   'the internal move is not callable by members or anon')
ok('_error' in q("select public._lc140_cfg()", None, 'anon'), 'the internal settings are not callable by anon')

print('\n%d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
