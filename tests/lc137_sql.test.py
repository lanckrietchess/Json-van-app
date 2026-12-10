#!/usr/bin/env python3
"""PostgreSQL test for sql/20261210500000_lc137_funnel_dashboard.sql (LC137, 9.101.0), on the real SQL chain of tests/lc132_sql.test.py
(lc122 ... lc122e, lc126, lc129, lc132, lc133, lc134, lc135, lc136).
The funnel record per lead and per app-link session: every step from the data that exists (a DM sent by hand from the queue, an API reply,
an imported thread, the invite's click / review / tour, a Stripe payment by the e-mail they signed in with), how each step was measured
(app / api / import / manual / stripe), never cleared and never moved later by a refresh, a hand mark replaced by a real measurement, a
session merged into its lead. Variants (opener A/B, by hand, the general link's ?v=), the A/B table with the minimum sample and z. The
queue import and the sync-all log rows. smm_growth with 0 leads (a new partner workspace) and with data: reels once per day across
Instagram and TikTok + logged by hand, the streak, outreach, the funnel with its biggest drop, Pro pacing, books, the import log. Goals.
Roles and grants.
Run: python3 tests/lc137_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc132_sql.test.py')).read()
setup = src[:src.index('# ---------- style and default openers ----------')].replace("DB = 'lc132'", "DB = 'lc137'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc132_sql.test.py'), '__name__': 'lc137'}
exec(compile(setup, 'lc132-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, PART, U1, U2, WS, WSP = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'PART', 'U1', 'U2', 'WS', 'WSP'])
apply('lc133', S('20261210100000_lc133_meta_messenger_tags.sql'))
apply('lc134', S('20261210200000_lc134_outbound_queue.sql'))
apply('paying stub', """create or replace function public._lc100_paying(p_email text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.licenses where lower(email) = lower(p_email) and tier >= 2 and not revoked) $$;
alter table public.lc45_payment_events add column if not exists tier text, add column if not exists product text, add column if not exists session_id text;""")
apply('lc135', S('20261210300000_lc135_dm_tour_checkin.sql'))
apply('lc136', S('20261210400000_lc136_onboarding_links.sql'))
apply('lc137', S('20261210500000_lc137_funnel_dashboard.sql'))
apply('lc137 again', S('20261210500000_lc137_funnel_dashboard.sql'))
J = lambda o: json.dumps(o).replace("'", "''")
LD = {k: '66666666-0000-0000-0000-0000000000%02d' % i for i, k in enumerate(['a', 'b', 'c', 'd', 'e'], 1)}
def lead(k, platform='instagram', source='manual', extra_cols='', extra_vals=''):
    PG("insert into public.smm_leads(id, workspace_id, platform, handle, ext_user_id, display_name, source%s) values ('%s', '%s', '%s', '%s_h', 'x-%s', '%s', '%s'%s)"
       % (extra_cols, LD[k], WS, platform, k, k, k.upper(), source, extra_vals))
def msg(k, d, ago, origin='api', sent_by='null', body='hi'):
    PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, at, origin, sent_by) values ('%s', '%s', '%s', '%s', now() - interval '%s', '%s', %s)"
       % (WS, LD[k], d, body, ago, origin, sent_by))
grow = lambda ws=WS, who=OWN, days=30: q("select public.smm_growth('%s', %d)" % (ws, days), who)
fun = lambda k: q("select public.smm_funnel_get('%s', '%s')" % (WS, LD[k]), OWN).get('funnel') or {}
refresh = lambda: PG("select public._lc137_refresh('%s')" % WS)

# ---------- 0. an empty workspace (0 leads) never breaks ----------
r = grow(WSP, PART)
ok(r.get('ok') and r['funnel']['n'] == 0 and r['funnel']['worst'] is None and r['records'] == 0 and r['ab'] == [] and r['imports']['runs'] == [], 'a partner workspace with 0 leads: ok, zeros, no worst step, empty A/B and log')
ok(len(r['rhythm']['days']) == 14 and r['rhythm']['today'] == 0 and r['rhythm']['streak'] == 0 and r['sales']['pro_week'] == 0 and r['sales']['source'] == 'funnel', 'the 14 days of reels are there (all 0) and sales come from the funnel for a partner')
ok(r['goals']['pro_week'] == 4 and r['goals']['pro_month'] == 16 and r['goals']['reels_day'] == 1, 'default goals: 1 reel a day, 4 Pro a week, 16 a month')
ok(grow(WS, U1).get('error') == 'not_allowed' and 'permission denied' in str(q("select public.smm_growth('%s', 30)" % WS, None, 'anon')), 'a member and anon cannot read the dashboard')

# ---------- 1. steps from the data that exists ----------
lead('a', extra_cols=', queue_kind', extra_vals=", 'follow'")
msg('a', 'out', '3 days', sent_by="'manual'", body='Hey A, thanks for the follow')
msg('a', 'in', '2 days', body='thanks! 1100 on chess.com')
PG("insert into public.lc126_invites(token, workspace_id, lead_id, kind, platform, context, created_at, opened_at) values ('tokA0000aaaa', '%s', '%s', 'personal', 'instagram', '[]', now() - interval '2 days', now() - interval '40 hours')" % (WS, LD['a']))
PG("update public.lc126_invites set card = '{\"fen\":\"x\"}'::jsonb, claimed_email = 'anna@x.be', tour_done_at = now() - interval '30 hours' where token = 'tokA0000aaaa'")
ok(PG("select card_at is not null from public.lc126_invites where token = 'tokA0000aaaa'"), 'the review card gets its time (account linked + first review)')
PG("insert into public.lc45_payment_events(source, status, email, amount_cents, tier, session_id, created_at) values ('dm', 'done', 'anna@x.be', 19950, 'pro', 'cs_1', now() - interval '20 hours')")
lead('b', source='dm_sync')
msg('b', 'out', '10 days', origin='import', body='old opener')
msg('b', 'in', '9 days', origin='import', body='old reply')
refresh()
f = fun('a')
ok(f.get('outreach_sent_via') == 'manual' and f.get('dm_replied_via') == 'api' and f.get('link_clicked_via') == 'app' and f.get('account_linked_via') == 'app' and f.get('tour_completed_via') == 'app',
   'lead A: sent by hand from the queue, reply from the API, click / review / tour measured by the app: ' + json.dumps({k: f.get(k) for k in f if k.endswith('_via')}))
ok(f.get('converted_pro_via') == 'stripe' and f['pro_cents'] == 19950 and f['source'] == 'instagram' and f['interaction_type'] == 'follow', 'A paid Pro (Stripe, by the e-mail they signed in with): €199.50, Instagram, follow')
f = fun('b')
ok(f.get('outreach_sent_via') == 'import' and f.get('dm_replied_via') == 'import' and f['interaction_type'] == 'dm_import', 'lead B: an imported thread is marked import, interaction dm_import')

# ---------- 2. never cleared, never later; a hand mark gives way to a measurement ----------
t0 = fun('a')['dm_replied_at']
PG("delete from public.smm_messages where lead_id = '%s' and dir = 'in'" % LD['a'])
refresh()
ok(fun('a')['dm_replied_at'] == t0, 'a refresh never clears a step (the reply stays after the message is gone)')
msg('a', 'in', '1 hour', body='later reply')
refresh()
ok(fun('a')['dm_replied_at'] == t0, 'a later measurement never moves a step later')
lead('c')
msg('c', 'out', '5 days', sent_by="'app'")
mark = lambda k, step, on, who=OWN, extra='': q("select public.smm_funnel_mark('%s', '%s', '%s', %s%s)" % (WS, LD[k], step, 'true' if on else 'false', extra), who)
r = mark('c', 'dm_replied', True)
ok(r.get('ok') and r['via'] == 'manual' and fun('c')['dm_replied_via'] == 'manual', 'a reply on another channel is marked by hand: via manual')
refresh()
ok(fun('c')['dm_replied_via'] == 'manual', 'a refresh keeps the hand mark')
msg('c', 'in', '10 minutes', body='replied for real')
refresh()
ok(fun('c')['dm_replied_via'] == 'api', 'a real measurement replaces the hand mark')
ok(mark('c', 'dm_replied', False).get('error') == 'measured', 'a measured step cannot be unmarked by hand')
r = mark('c', 'link_clicked', True); ok(mark('c', 'link_clicked', False).get('cleared') and fun('c').get('link_clicked_at') is None, 'a hand mark can be undone')
r = mark('c', 'converted_book', True, extra=", null, 999")
ok(fun('c')['converted_book_via'] == 'manual' and fun('c')['book_cents'] == 999, 'a sale outside Stripe marked by hand, with its amount')
ok(mark('a', 'dm_replied', True).get('kept'), 'marking a step that was measured keeps the measurement')
ok(mark('c', 'nope', True).get('error') == 'bad_step' and mark('c', 'dm_replied', True, U1).get('error') == 'not_allowed', 'a wrong step and a member are refused')

# ---------- 3. a general app-link session, its variant, and its merge into the lead ----------
s = q("select public.lc136_session('dev-gen-11111', 'tiktok', '', '', '', null)", None, 'anon')
tok = s['token']
ok(q("select public.lc137_variant('%s', 'dev-gen-11111', 'b')" % tok, None, 'anon').get('set'), 'the general link\'s ?v=b is kept for the session (anon, its own device)')
ok(not q("select public.lc137_variant('%s', 'dev-other-222', 'a')" % tok, None, 'anon').get('set'), 'another device cannot change it')
refresh()
gk = PG("select row_to_json(f) from public.smm_funnel f where key = 'inv:%s'" % tok)
ok(gk and gk['source'] == 'tiktok' and gk['interaction_type'] == 'app_link' and gk['link_clicked_via'] == 'app' and gk['ab_test'] == 'Link: tiktok' and gk['ab_variant'] == 'B', 'the TikTok session is a record of its own: click measured, variant B')
mark_ok = PG("update public.smm_funnel set tour_completed_at = now() - interval '1 hour', tour_completed_via = 'manual' where key = 'inv:%s' returning 1" % tok)
q("select public.lc136_session('dev-gen-11111', 'tiktok', '', 'cleo_gen', 'chesscom', '%s')" % tok, None, 'anon')
refresh()
lid = PG("select lead_id from public.lc126_invites where token = '%s'" % tok)
m = PG("select row_to_json(f) from public.smm_funnel f where key = 'lead:%s'" % lid)
ok(m and m['link_clicked_via'] == 'app' and m['tour_completed_via'] == 'manual' and m['ab_variant'] == 'B' and m['source'] == 'tiktok' and m['token'] == tok,
   'with a name the session becomes a lead: its record (hand mark and variant included) moves into the lead\'s')
ok(PG("select count(*) from public.smm_funnel where key = 'inv:%s'" % tok) == 0, 'and the session record is gone (no double count)')

# ---------- 4. A/B: opener variants, by hand, the minimum sample, z ----------
op = PG("select id from public.smm_openers where workspace_id = '%s' and trigger = 'follow'" % WS)
PG("update public.smm_openers set name = 'Follow opener' where id = '%s'" % op)
PG("""insert into public.smm_leads(workspace_id, platform, handle, ext_user_id, display_name, source, opener_id, opener_variant)
  select '%s', 'instagram', 'ab' || i, 'ab-' || i, 'AB ' || i, 'manual', '%s', case when i %% 2 = 0 then 'A' else 'B' end from generate_series(1, 20) i""" % (WS, op))
PG("""insert into public.smm_messages(workspace_id, lead_id, dir, body, at, origin, sent_by) select '%s', id, 'out', 'hey', now() - interval '2 days', 'api', 'auto' from public.smm_leads where handle like 'ab%%'""" % WS)
PG("""insert into public.smm_messages(workspace_id, lead_id, dir, body, at, origin) select '%s', id, 'in', 'yo', now() - interval '1 day', 'api' from public.smm_leads where handle like 'ab%%' and opener_variant = 'B'""" % WS)
PG("delete from public.smm_funnel_runs")
r = grow()
t = next((x for x in r['ab'] if x['test'] == 'Opener: Follow opener'), None)
va = {v['variant']: v for v in (t or {}).get('variants', [])}
ok(t and va['A']['n'] == 10 and va['B']['n'] == 10 and va['B']['reply_rate'] == 100 and va['A']['reply_rate'] == 0, 'per variant: 10 leads each, B 100% replies, A 0%')
ok(t['enough'] is False and t['need'] == 30 and t['smallest'] == 10 and t['z'] is not None and t['metric'] == 'reply_rate', 'too few leads: enough = false (need 30 per variant), z is still given: ' + str(t.get('z')))
PG("""insert into public.smm_leads(workspace_id, platform, handle, ext_user_id, display_name, source, opener_id, opener_variant)
  select '%s', 'instagram', 'ab2' || i, 'ab2-' || i, 'AB2 ' || i, 'manual', '%s', case when i %% 2 = 0 then 'A' else 'B' end from generate_series(1, 44) i""" % (WS, op))
PG("delete from public.smm_funnel_runs")
t = next(x for x in grow()['ab'] if x['test'] == 'Opener: Follow opener')
ok(t['enough'] is True and t['smallest'] == 32, 'with 32 per variant the sample is big enough')
r = q("select public.smm_funnel_variant('%s', array['%s']::uuid[], 'Offer message', 'a')" % (WS, LD['b']), OWN)
ok(r.get('ok') and r['n'] == 1 and fun('b')['ab_test'] == 'Offer message' and fun('b')['ab_variant'] == 'A' and fun('b')['ab_manual'], 'a variant set by hand (an offer message test)')
refresh(); ok(fun('b')['ab_variant'] == 'A', 'a refresh keeps the hand-set variant')
q("select public.smm_funnel_variant('%s', array['%s']::uuid[], '', '')" % (WS, LD['b']), OWN)
ok(fun('b')['ab_test'] is None and not fun('b')['ab_manual'], 'clearing gives the variant back to the data')
ok(q("select public.smm_funnel_variant('%s', array['%s']::uuid[], '', 'B')" % (WS, LD['b']), OWN).get('error') == 'no_test', 'a variant needs a test name')

# ---------- 5. the import log ----------
rows = [{'platform': 'instagram', 'kind': 'follow', 'handle': 'imp_%d' % i} for i in range(4)] + [{'platform': 'instagram', 'kind': 'follow', 'handle': 'priv_1', 'is_private': True}]
r = q("select public.smm_queue_import('%s', '%s', '%s')" % (WS, J(rows), J({'label': 'followers_1.json'})), OWN)
ok(r.get('ok') and r['added'] == 5 and r['new_leads'] == 5 and r['private'] == 1, 'queue import: 5 rows, 5 new leads, 1 private: ' + json.dumps(r))
r = q("select public.smm_queue_import('%s', '%s')" % (WS, J(rows[:3])), OWN)
ok(r.get('ok') and r['duplicates'] == 3 and r['new_leads'] == 0, 'the same rows again: 3 duplicates, no new lead (the old 2-argument call still works)')
runs = grow()['imports']['runs']
qi = [x for x in runs if x['source'] == 'queue_import']
ok(len(qi) == 2 and qi[-1]['rows'] == 5 and qi[-1]['private'] == 1 and qi[-1]['new_leads'] == 5 and qi[-1]['label'] == 'followers_1.json' and qi[0]['duplicates'] == 3, 'each batch is a log row: rows read, private, new leads, duplicates')
r = q("select public.smm_import_log_add('%s', '%s')" % (WS, J({'label': 'Update & Sync All Channels', 'rows': 120, 'new_leads': 4, 'failed': 1, 'error': 'TikTok: not connected', 'seconds': 14, 'steps': [{'name': 'Instagram DMs', 'ok': True}, {'name': 'TikTok', 'ok': False}]})), OWN)
ok(r.get('ok'), 'sync-all writes one summary row')
sa = [x for x in grow()['imports']['runs'] if x['source'] == 'sync_all'][0]
ok(sa['status'] == 'error' and sa['rows'] == 120 and sa['new_leads'] == 4 and sa['error'] == 'TikTok: not connected' and len(sa['detail']) == 2, 'its steps, numbers and the failed step are kept')
q("select public.smm_import_log_add('%s', '{}')" % WS, OWN); q("select public.smm_import_log_add('%s', '{}')" % WS, OWN)
ok(q("select public.smm_import_log_add('%s', '{}')" % WS, OWN).get('error') == 'slow_down', 'a loop guard: at most 3 sync-all rows a minute')
ok(q("select public.smm_import_log_add('%s', '{}')" % WS, U1).get('error') == 'not_allowed', 'a member cannot write the log')
PG("insert into public.smm_sync(workspace_id, platform, kind, label, status, started_at) values ('%s', 'instagram', 'api', 'DM sync', 'running', now() - interval '2 hours')" % WS)
ok(any(x['status'] == 'stopped' for x in grow()['imports']['runs']), 'a sync still running after 30 minutes shows as stopped')

# ---------- 6. the dashboard with data ----------
PG("insert into public.smm_posts(workspace_id, platform, post_id, permalink, posted_at) values ('%s', 'instagram', 'r1', 'https://www.instagram.com/reel/abc/', now()), ('%s', 'tiktok', 't1', 'https://tiktok.com/@k/video/1', now()), ('%s', 'instagram', 'p1', 'https://www.instagram.com/p/xyz/', now() - interval '1 day')" % (WS, WS, WS))
ok(q("select public.smm_rhythm_set('%s', (now() at time zone 'Europe/Brussels')::date - 1, 1)" % WS, OWN).get('ok'), 'a reel of yesterday logged by hand')
ok(q("select public.smm_rhythm_set('%s', (now() at time zone 'Europe/Brussels')::date + 1, 1)" % WS, OWN).get('error') == 'bad_day', 'a future day is refused')
r = grow()
rh = r['rhythm']
ok(rh['today'] == 1 and rh['streak'] == 2, 'today: the same reel on Instagram and TikTok counts once; with yesterday (by hand) the streak is 2: ' + json.dumps({k: rh[k] for k in ('today', 'week', 'streak')}))
fn = r['funnel']
ok(fn['outreach'] >= 4 and fn['replied'] >= 3 and fn['clicked'] >= 1 and fn['linked'] >= 1 and fn['tour'] >= 1 and fn['pro'] == 1 and fn['book'] == 1 and len(fn['steps']) == 5, 'the funnel counts every step: ' + json.dumps({k: fn[k] for k in ('outreach', 'replied', 'clicked', 'linked', 'tour', 'pro', 'book')}))
ok(fn['worst'] and fn['worst']['from'] == 'Replies' and fn['worst']['to'] == 'Link clicks', 'the biggest drop is marked: ' + json.dumps(fn['worst']))
ok(r['sales']['pro_week'] >= 0 and r['sales']['pro_month'] == 1 and r['sales']['source'] == 'stripe' and r['sales']['pro_cents_month'] == 19950 and r['sales']['pro_month_funnel'] == 1, 'Pro this month from Stripe: 1, €199.50, and 1 of them came through the funnel')
ok(r['sales']['pace_month'] is not None and r['sales']['pace_week'] is not None, 'weekly and monthly pacing is given')
ok(r['via']['outreach_sent']['manual'] >= 1 and r['via']['outreach_sent']['import'] == 1 and r['via']['dm_replied']['api'] >= 1 and r['via']['converted_pro']['stripe'] == 1, 'how each step was measured (app / api / import / manual / stripe)')
src_rows = {(x['source'], x['interaction_type']) for x in r['by_source']}
ok(('instagram', 'follow') in src_rows and ('tiktok', 'app_link') in src_rows and ('instagram', 'dm_import') in src_rows, 'per source and interaction type')
ok(r['outreach']['queue_open'] >= 4 and r['outreach']['week'] >= 0, 'outreach: the open queue and what was sent')

# ---------- 7. goals ----------
r = q("select public.smm_growth_goals_save('%s', '%s')" % (WS, J({'pro_week': 5, 'pro_month': 9999, 'reels_day': 2, 'outreach_day': 30, 'evil': 1})), OWN)
ok(r.get('ok') and r['goals']['pro_week'] == 5 and r['goals']['pro_month'] == 2000 and r['goals']['reels_day'] == 2 and r['goals']['outreach_day'] == 30 and 'evil' not in r['goals'], 'goals are saved and clamped')
ok(PG("select (settings -> 'kpi_model' ->> 'target_pro')::int from public.smm_workspaces where id = '%s'" % WS) == 2000 and PG("select (settings ->> 'queue_daily_limit')::int from public.smm_workspaces where id = '%s'" % WS) == 30,
   'the monthly Pro goal is the KPI model\'s target, the outreach goal the queue\'s daily limit')
ok(q("select public.smm_growth_goals_save('%s', '{}')" % WS, U1).get('error') == 'not_allowed', 'a member cannot change goals')

# ---------- 8. grants ----------
for fn_ in ["public._lc137_refresh('%s')" % WS, "public._lc137_sales()", "public.lc137_refresh_all()"]:
    ok('permission denied' in str(q("select %s" % fn_, OWN)), 'internal %s is not callable by members' % fn_.split('(')[0])
ok('permission denied' in str(q("select public.smm_funnel_mark('%s', '%s', 'dm_replied', true)" % (WS, LD['c']), None, 'anon')), 'anon cannot mark steps')
ok(PG("select public.lc137_refresh_all()") >= 1, 'the 15-minute job runs')
print('%d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
