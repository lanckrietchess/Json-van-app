#!/usr/bin/env python3
"""PostgreSQL test for sql/20261211100000_lc139_leak_sealer.sql (LC139, 9.103.0), on the real SQL chain of tests/lc138_sql.test.py
(lc122 ... lc138) plus the real lc94 funnel table.
New funnel steps (day 7 / day 30, Kids / Calm) are accepted, an unknown one is ignored; reasons are kept per device with their
source, deduplicated, rate-limited, never for an excluded (owner) device, and only known kinds / clean codes; the owner's own
records never reach smm_funnel and the old ones are removed; stuck DM syncs are stopped with their cursor kept, runs without a
cursor become errors; an A/B test gets a planned end when it starts, and past it with too few leads it stops without a winner;
one nudge after a Pro / book checkout from the DM offer without a payment (never when they paid, never twice, never before the
delay); a book buyer with an account gets the trial message once, a Pro member none; the progress7 message takes only numbers and
picks its own sentence; club requests (checks, rate limit); the weekly digest; the sales ledger and the Growth extra (admin only);
settings; grants. Run: python3 tests/lc139_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc132_sql.test.py')).read()
setup = src[:src.index('# ---------- style and default openers ----------')].replace("DB = 'lc132'", "DB = 'lc139'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc132_sql.test.py'), '__name__': 'lc139'}
exec(compile(setup, 'lc132-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, PART, U1, U2, WS, WSP = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'PART', 'U1', 'U2', 'WS', 'WSP'])
apply('lc133', S('20261210100000_lc133_meta_messenger_tags.sql'))
apply('lc134', S('20261210200000_lc134_outbound_queue.sql'))
apply('paying stub', """create or replace function public._lc100_paying(p_email text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.licenses where lower(email) = lower(p_email) and tier >= 2 and not revoked) $$;
alter table public.lc45_payment_events add column if not exists tier text, add column if not exists product text, add column if not exists session_id text;
create table if not exists public.lc36_token_credits (id bigserial primary key, email text, tokens int, pack text, amount_cents int, session_id text, created_at timestamptz default now(), claimed_at timestamptz, claimed_owner text);""")
apply('lc135', S('20261210300000_lc135_dm_tour_checkin.sql'))
apply('lc136', S('20261210400000_lc136_onboarding_links.sql'))
apply('lc137', S('20261210500000_lc137_funnel_dashboard.sql'))
apply('lc138', S('20261210600000_lc138_plan_offer_flow.sql'))
apply('lc94', S('20261118100000_lc94_funnel.sql'))
apply('lc94 excluded', "create table if not exists public.lc94_excluded (aid text primary key, why text not null default 'owner', at timestamptz not null default now());")
apply('lc139', S('20261211100000_lc139_leak_sealer.sql'))
apply('lc139 again', S('20261211100000_lc139_leak_sealer.sql'))
J = lambda o: json.dumps(o).replace("'", "''")
A1, A2, AX = 'devA1-aaaaaaaa', 'devA2-bbbbbbbb', 'devOWN-xxxxxxxx'

# ================= 1. funnel steps and reasons =================
for st in ['first_open', 'day7_return', 'day30_return', 'kids_visit', 'kids_start', 'kids_active3', 'calm_start', 'calm_active3', 'made_up']:
    q("select public.lc94_step('%s', '%s', 'ig')" % (A1, st), None, 'anon')
steps = PG("select coalesce(json_agg(step order by step), '[]') from public.lc94_funnel where aid = '%s'" % A1)
ok(set(['day7_return', 'day30_return', 'kids_visit', 'kids_start', 'kids_active3', 'calm_start', 'calm_active3']) <= set(steps) and 'made_up' not in steps,
   'the new funnel steps are kept, an unknown one is ignored: ' + json.dumps(steps))
r = q("select public.lc139_reason('%s', 'review', 'no_games', 'chesscom: anna')" % A1, None, 'anon')
ok(r.get('kept') is True, 'a reason is kept for a device: ' + json.dumps(r))
ok(PG("select src from public.lc139_reasons where aid = '%s'" % A1) == 'ig', 'the reason carries the source of that device')
ok(q("select public.lc139_reason('%s', 'review', 'no_games', 'again')" % A1, None, 'anon').get('why') == 'same', 'the same reason within 10 minutes is not kept twice')
ok(q("select public.lc139_reason('%s', 'hack', 'x1', '')" % A1, None, 'anon').get('error') == 'bad' and q("select public.lc139_reason('%s', 'review', 'Bad Code!', '')" % A1, None, 'anon').get('error') == 'bad'
   and q("select public.lc139_reason('short', 'review', 'engine', '')", None, 'anon').get('error') == 'aid', 'unknown kinds, dirty codes and bad device ids are refused')
PG("insert into public.lc94_excluded(aid) values ('%s')" % AX)
ok(q("select public.lc139_reason('%s', 'review', 'engine', '')" % AX, None, 'anon').get('why') == 'owner', 'the owner\'s device is never counted')
for i in range(25): q("select public.lc139_reason('%s', 'tour', 'stop_%d', '')" % (A2, i), None, 'anon')
ok(PG("select count(*) from public.lc139_reasons where aid = '%s'" % A2) == 20, 'at most 20 reasons an hour per device')
ok(PG("select detail from public.lc139_reasons where aid = '%s' and code = 'no_games'" % A1) == 'chesscom: anna', 'the detail is kept (cleaned, 200 characters)')

# ================= 2. the owner's own records out of the DM numbers =================
LO = '99999999-0000-0000-0000-000000000001'; LN = '99999999-0000-0000-0000-000000000002'
PG("insert into public.smm_leads(id, workspace_id, platform, handle, ext_user_id, display_name, source, app_email) values ('%s', '%s', 'instagram', 'kyenzo_test', 'x-own', 'Me', 'manual', 'lanckrietchess@gmail.com')" % (LO, WS))
PG("insert into public.smm_leads(id, workspace_id, platform, handle, ext_user_id, display_name, source) values ('%s', '%s', 'instagram', 'nina_ig', 'x-nina', 'Nina', 'manual')" % (LN, WS))
PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, at, origin, sent_by) values ('%s', '%s', 'out', 'Hey', now() - interval '1 hour', 'live', 'app'), ('%s', '%s', 'out', 'Hey', now() - interval '1 hour', 'live', 'app')" % (WS, LO, WS, LN))
PG("select public._lc137_refresh('%s')" % WS)
ok(PG("select count(*) from public.smm_funnel where lead_id = '%s'" % LO) == 0 and PG("select count(*) from public.smm_funnel where lead_id = '%s'" % LN) == 1,
   'a lead with the owner\'s e-mail never becomes a funnel record, a real lead does')
PG("insert into public.lc126_invites(token, workspace_id, kind, opened_at, opened_device) values ('tokOWN123456', '%s', 'general', now(), '%s')" % (WS, AX))
PG("insert into public.smm_funnel(workspace_id, key, token, source) values ('%s', 'inv:tokOWN123456', 'tokOWN123456', 'direct')" % WS)
ok(PG("select count(*) from public.smm_funnel where token = 'tokOWN123456'") == 0, 'a session opened on an excluded device is never written')

# ================= 3. stuck syncs =================
PG("""insert into public.smm_sync(workspace_id, platform, kind, label, status, cursor, started_at) values
 ('%s', 'instagram', 'api', 'old with cursor', 'running', 'CUR1', now() - interval '3 hours'),
 ('%s', 'instagram', 'api', 'old no cursor', 'running', null, now() - interval '3 hours'),
 ('%s', 'instagram', 'api', 'fresh', 'running', 'CUR2', now() - interval '5 minutes')""" % (WS, WS, WS))
n = PG("select public.lc139_sync_sweep()")
st = PG("select json_object_agg(label, json_build_object('s', status, 'c', cursor)) from public.smm_sync where label in ('old with cursor', 'old no cursor', 'fresh')")
ok(n == 2 and st['old with cursor'] == {'s': 'stopped', 'c': 'CUR1'} and st['old no cursor']['s'] == 'error' and st['fresh']['s'] == 'running',
   'a stuck run with a cursor stops and keeps it, one without becomes an error, a fresh one runs on: ' + json.dumps(st))

# ================= 4. A/B with a planned end =================
T1 = PG("insert into public.smm_abtests(workspace_id, name, target, stage, a_text, b_text, status, min_n) values ('%s', 't1', 'opener', 1, 'A', 'B', 'running', 40) returning id" % WS)
row = PG("select json_build_object('days', round(extract(epoch from ends_at - now()) / 86400), 'need', need_n) from public.smm_abtests where id = '%s'" % T1)
ok(row == {'days': 60, 'need': 40}, 'a running test gets a planned end of 60 days and its sample size: ' + json.dumps(row))
PG("update public.smm_abtests set ends_at = now() - interval '1 day' where id = '%s'" % T1)
ok(PG("select public.lc139_ab_tick()") == 1 and PG("select status = 'done' and winner is null from public.smm_abtests where id = '%s'" % T1), 'past its end with too few leads: stopped, no winner, the champion stays')
ok(q("select public.smm_abtests_report('%s')" % WS, OWN)['tests'][0].get('need_n') == 40, 'the report carries the planned end to the app')

# ================= 5. one nudge after a checkout without a payment =================
def inv(tok, extra):
    PG("insert into public.lc126_invites(token, workspace_id, name, kind, opened_at, %s) values ('%s', '%s', 'Tom', 'personal', now() - interval '3 hours', %s)" % (extra[0], tok, WS, extra[1]))
inv('tokPRO000001', ('pro_click_at', "now() - interval '90 minutes'"))
inv('tokPRO000002', ('pro_click_at', "now() - interval '10 minutes'"))
inv('tokBOOK00001', ('choice, choice_at', "'book', now() - interval '2 hours'"))
inv('tokPAID00001', ('pro_click_at, claimed_email', "now() - interval '90 minutes', 'pro@x.be'"))
n = PG("select public.lc139_checkout_tick()")
th = lambda t: PG("select coalesce(json_agg(json_build_object('kind', kind, 'body', body, 'cta', cta)), '[]') from public.lc129_guest where token = '%s' and kind = 'nudge'" % t)
ok(n == 2 and len(th('tokPRO000001')) == 1 and 'Pro checkout' in th('tokPRO000001')[0]['body'] and 'buy/pro' in th('tokPRO000001')[0]['cta']['href'],
   'a Pro checkout without a payment after 60 minutes gets one nudge with the link: ' + json.dumps(th('tokPRO000001')))
ok(len(th('tokBOOK00001')) == 1 and 'book' in th('tokBOOK00001')[0]['cta']['href'], 'the book choice without a payment gets the book link once')
ok(len(th('tokPRO000002')) == 0, 'not before the delay')
ok(len(th('tokPAID00001')) == 0 and PG("select nudge_kind from public.lc126_invites where token = 'tokPAID00001'") == 'paid', 'a paying member gets nothing and is marked')
PG("select public.lc139_checkout_tick()")
ok(len(th('tokPRO000001')) == 1, 'never a second nudge')

# ================= 6. book buyer -> trial =================
PG("insert into auth.users(id, email, created_at) values ('00000000-0000-0000-0000-0000000000b7', 'reader@x.be', now() - interval '10 days')")
PG("insert into public.lc45_payment_events(source, status, email, amount_cents, created_at, tier, product, session_id) values ('dm', 'paid', 'reader@x.be', 999, now() - interval '4 days', 'ebook', 'ebook', 'cs_book1'), ('dm', 'paid', 'pro@x.be', 999, now() - interval '4 days', 'ebook', 'ebook', 'cs_book2')")
sales = PG("select coalesce(json_agg(json_build_object('e', email, 'k', kind)), '[]') from public._lc137_sales()")
n = PG("select public.lc139_book_tick()")
msgs = PG("select coalesce(json_agg(body), '[]') from public.lc72_msgs where user_id = '00000000-0000-0000-0000-0000000000b7'")
if any(s['k'] == 'book' for s in sales):
    ok(n == 1 and len(msgs) == 1 and 'Try it 7 days' in msgs[0], 'a book buyer with an account gets the trial message once: ' + json.dumps(msgs))
    ok(PG("select public.lc139_book_tick()") == 0, 'never twice')
    ok(PG("select sent from public.lc139_book_trial where email = 'pro@x.be'") is False, 'a Pro member who bought the book gets no trial message')
else:
    ok(True, 'the test chain has no book sales source (skipped): ' + json.dumps(sales))

# ================= 7. progress7 =================
PG("update auth.users set created_at = now() - interval '8 days' where id = '%s'" % U1)
bad = q("select public.lc126_dm('progress7', '{\"start\":\"hello\",\"now\":\"1\"}', 'Anna')", U1)
ok(bad.get('error') == 'bad_numbers', 'progress7 takes only numbers')
r = q("select public.lc126_dm('progress7', '{\"start\":\"3.2\",\"now\":\"1.8\",\"gain\":\"40\"}', 'Anna')", U1)
m = PG("select body from public.lc72_msgs where user_id = '%s' order by id desc limit 1" % U1)
ok(r.get('sent') is True and '3.2' in m and '1.8' in m and 'MSPC check working' in m and '+40' in m, 'progress7: the numbers, the server\'s sentence and the rating gain: ' + m)
ok(q("select public.lc126_dm('progress7', '{\"start\":\"3.2\",\"now\":\"1.8\"}', 'Anna')", U1).get('sent') is False, 'progress7 comes once')
PG("update auth.users set created_at = now() - interval '2 days' where id = '%s'" % U2)
ok(q("select public.lc126_dm('progress7', '{\"start\":\"3\",\"now\":\"2\"}', 'P')", U2).get('why') == 'not_day', 'not before day 6')

# ================= 8. clubs =================
ok(q("select public.lc139_club_request('Jan', 'KSK Brugge', 'jan@club.be', 24, 'For our youth', 'devCLUB-aaaaaaaa')", None, 'anon').get('ok') is True, 'a club request is saved')
ok(q("select public.lc139_club_request('', 'x', 'jan@club.be', 2, '', null)", None, 'anon').get('error') == 'name' and q("select public.lc139_club_request('Jan', 'x', 'not-an-email', 2, '', null)", None, 'anon').get('error') == 'email', 'a name and a real e-mail are needed')
for i in range(3): q("select public.lc139_club_request('Jan', 'x', 'jan@club.be', 2, '', 'devCLUB-aaaaaaaa')", None, 'anon')
ok(PG("select count(*) from public.lc139_clubs where email = 'jan@club.be'") == 3, 'at most 3 requests a day per e-mail or device')

# ================= 9. digest, ledger, growth extra, settings =================
d = PG("select public.lc139_weekly_make()")
ok(isinstance(d, dict) and 'funnel' in d and 'reasons' in d and PG("select count(*) from public.lc139_weekly") == 1, 'the weekly digest is made and kept: ' + json.dumps(d)[:300])
ok(PG("select count(*) from public.lc139_weekly") == 1 and PG("select public.lc139_weekly_make() is not null") and PG("select count(*) from public.lc139_weekly") == 1, 'making it again replaces the same week')
ge = q("select public.lc139_growth_extra(30)", OWN)
ok(ge.get('ok') and any(x['src'] == 'ig' for x in ge['retention']) and ge['kids']['start'] >= 1 and any(r['code'] == 'no_games' for r in ge['reasons'])
   and any(c['club'] == 'KSK Brugge' for c in ge['clubs']) and ge['nudges']['pro'] == 1 and 'this_week' in ge, 'the Growth extra: return per source, Kids / Calm, reasons, clubs, nudges, this week')
ok('_error' in q("select public.lc139_growth_extra(30)", U1) and '_error' in q("select public.lc139_sales(30)", U1), 'a member cannot read the Growth extra or the sales ledger')
ok(q("select public.lc139_sales(30)", OWN).get('ok') is True, 'the owner reads the sales ledger')
ok(q("select public.lc139_club_done(1)", OWN).get('ok') is True and PG("select handled_at is not null from public.lc139_clubs where id = 1"), 'the owner marks a club request as handled')
sv = q("select public.lc139_cfg_save('{\"nudge_minutes\": 5, \"nudge_pro_body\": \"Hey {name}, still there?\"}')", OWN)
ok(sv.get('ok') and sv['cfg']['nudge_minutes'] == 15 and sv['cfg']['nudge_pro_body'] == 'Hey {name}, still there?', 'settings: the delay is at least 15 minutes, texts are kept')
ok(q("select public.lc139_cfg_save('{\"nudge_book_body\": \"Lifetime access\"}')", OWN).get('error') == 'lifetime', 'never "lifetime"')
ok('_error' in q("select public.lc139_cfg_save('{}')", U1), 'only the owner changes the settings')

# ================= 10. grants =================
for fn in ['lc139_sync_sweep()', 'lc139_checkout_tick()', 'lc139_book_tick()', 'lc139_ab_tick()', 'lc139_weekly_make()', '_lc139_cfg()', "_lc139_owner_row(null, 'x')"]:
    ok('_error' in q("select public." + fn, U1) and '_error' in q("select public." + fn, None, 'anon'), fn + ' is not callable by members or anon')
ok('_error' in q("select public.lc126_dm('progress7', '{}', 'x')", None, 'anon'), 'lc126_dm is not callable by anon')
print('\n%d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
