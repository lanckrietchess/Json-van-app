#!/usr/bin/env python3
"""PostgreSQL test for sql/20261226120000_lc174_my_month.sql (LC174: your month of Pro), on the real chain of tests/lc173_sql.test.py: when a month began and
ends (free days, first month, a gift, given, a year, months in a row, a gap), the goal, the ticks and the numbers follow the account and take only sane
values, nobody reads somebody else's, the owner's list, three messages at most and never at the wrong moment, an account that is gone keeps nothing.
Run: python3 tests/lc174_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc140_sql.test.py')).read()
setup = src[:src.index('# ================= 1. settings =================')].replace("\"DB = 'lc140'\"", "\"DB = 'lc174'\"").replace("__name__': 'lc140'", "__name__': 'lc174'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc140_sql.test.py'), '__name__': 'lc174'}
exec(compile(setup, 'lc140-setup', 'exec'), g)
H = g['g']; apply, S, q, PG, ok, OWN, U1 = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1'])
cols = PG("select string_agg(column_name, ',') from information_schema.columns where table_schema = 'public' and table_name = 'licenses'") or ''
apply('live columns', """alter table public.licenses add column if not exists created_at timestamptz not null default now(); alter table public.licenses add column if not exists status text default 'active'; alter table public.licenses add column if not exists revoked boolean default false;
alter table public.licenses add column if not exists license_key text; alter table public.licenses add column if not exists source text; alter table public.licenses add column if not exists expires_at timestamptz; alter table public.licenses add column if not exists tier smallint;
alter table auth.users add column if not exists last_sign_in_at timestamptz;
create schema if not exists arena; create table if not exists arena.lc34_pro_sales (session_id text, email text, plan text, created bigint, license_key text);
alter table arena.lc34_pro_sales add column if not exists plan text; alter table arena.lc34_pro_sales add column if not exists license_key text; alter table arena.lc34_pro_sales add column if not exists created bigint;
create table if not exists public.lc172_given (id bigserial primary key, email text, license_key text);
create table if not exists public.lc59_links (user_id uuid primary key, email text, site text, uname text, start_rating int, last_rating int);
create table if not exists public.t_after (email text primary key, v jsonb);
create or replace function public._lc155_after(p_email text) returns jsonb language sql stable as $$ select v from public.t_after where email = lower(p_email) $$;
create table if not exists public.t_told (uid uuid, subject text, body text, href text);
create or replace function public._lc171_tell(p_uid uuid, p_email text, p_name text, p_subject text, p_body text, p_label text, p_href text) returns void language sql as $$ insert into public.t_told values (p_uid, p_subject, p_body, p_href) $$;""")
apply('lc174', S('20261226120000_lc174_my_month.sql')); apply('lc174 again', S('20261226120000_lc174_my_month.sql'))
raw = S('20261226120000_lc174_my_month.sql').lower(); ok(not any(w in raw for w in ['delete', 'drop ', 'truncate']), 'nothing in it takes data away')
mail = PG("select email from auth.users where id = '%s'" % U1); E1 = (mail or '').lower(); ok(bool(E1), 'a member: ' + E1)
req = {c for c in ['kind', 'lifetime'] if c in cols}
def lic(key, tier, start, end, source='stripe', email=None): PG("insert into public.licenses (license_key, email, tier, source, created_at, expires_at, status, revoked) values ('%s', '%s', %d, '%s', now() + interval '%s', %s, 'active', false)" % (key, email or E1, tier, source, start, "now() + interval '%s'" % end if end else 'null'))
def clear(): PG("delete from public.licenses where lower(email) = '%s'" % E1); PG("delete from public.t_after"); PG("delete from arena.lc34_pro_sales where email = '%s'" % E1); PG("delete from public.lc172_given where email = '%s'" % E1)
span = lambda e=None: PG("select public._lc174_span('%s')" % (e or E1)); days = lambda f: PG("select round((extract(epoch from ('%s'::timestamptz - now())) / 86400)::numeric, 1)" % f)

clear(); ok(not span() and PG("select public._lc174_span('') is null") == 't', 'no Pro = no month')
lic('LC-M1', 2, '-5 days', '26 days'); PG("insert into arena.lc34_pro_sales (session_id, email, plan, created, license_key) values ('cs_1', '%s', 'monthly', 1, 'lc-m1')" % E1); s = span()
ok(s['kind'] == 'month' and s['first'] is True and s['renews'] is True and float(days(s['start'])) == -5.0 and float(days(s['end'])) == 26.0, 'the first paid month: ' + json.dumps(s))
PG("insert into public.t_after values ('%s', jsonb_build_object('in_trial', true, 'month_ends', now() + interval '33 days'))" % E1); s = span(); ok(s['kind'] == 'trial' and float(days(s['end'])) == 33.0, 'the free days: the end of the first month behind them')
clear(); lic('LC-Y', 2, '-300 days', '65 days'); PG("insert into arena.lc34_pro_sales (session_id, email, plan, created, license_key) values ('cs_2', '%s', 'yearly', 1, 'LC-Y')" % E1); ok(span()['kind'] == 'year', 'a year'); PG("update public.licenses set expires_at = now() + interval '20 days' where license_key = 'LC-Y'"); ok(span()['kind'] == 'year', 'also in its last weeks')
clear(); lic('LC-M5', 2, '-140 days', '10 days'); PG("insert into arena.lc34_pro_sales (session_id, email, plan, created, license_key) values ('cs_3', '%s', 'monthly', 1, 'LC-M5')" % E1); s = span(); ok(s['kind'] == 'month' and s['first'] is False, 'the fifth month in a row is a month, not a year and not the first')
clear(); lic('LC-G', 2, '-3 days', '28 days', 'gift'); ok(span()['kind'] == 'gift' and span()['renews'] is False, 'a gift stops by itself')
clear(); lic('LC-A', 3, '-3 days', '28 days', 'admin'); PG("insert into public.lc172_given (email, license_key) values ('%s', 'LC-A')" % E1); ok(span()['kind'] == 'given' and span()['vip'] is True, 'given by Kyenzo')
clear(); lic('LC-1', 2, '-34 days', '-3 days', 'gift'); lic('LC-2', 2, '-3 days', '28 days'); s = span(); ok(float(days(s['start'])) == -34.0, 'a month right after a gift: Pro since the gift')
clear(); lic('LC-1', 2, '-90 days', '-59 days'); lic('LC-2', 2, '-3 days', '28 days'); ok(float(days(span()['start'])) == -3.0, 'after a gap it starts again')
clear(); lic('LC-R', 2, '-3 days', '28 days'); PG("update public.licenses set revoked = true where license_key = 'LC-R'"); ok(not span(), 'a licence that was taken back is no Pro')

# the member's own row
ok(q("select public.lc174_get()", None, 'anon').get('_error') is not None, 'a guest cannot ask')
clear(); r = q("select public.lc174_get()", U1); ok(r['ok'] and r['span'] is None and r['goal'] == '', 'without Pro: an empty answer')
lic('LC-M', 2, '-5 days', '26 days'); r = q("select public.lc174_get()", U1); ok(r['span']['kind'] == 'month' and r['goal'] == '' and r['done'] == {}, 'with Pro: the month')
r = q("""select public.lc174_put('{"goal": "endgame", "done": {"1a": "2026-12-26", "1b": "nope", "<x>": "2026-12-26"}, "base": {"n": 20, "err": 3.44, "acc": 71, "elo": 1020, "x": 5}, "cur": {"n": 3, "err": 999, "acc": 80}}')""", U1)
ok(r['goal'] == 'endgame' and r['done'] == {'1a': '2026-12-26'} and r['base'] == {'n': 20.0, 'err': 3.4, 'acc': 71.0, 'elo': 1020.0} and r['cur'] == {'n': 3.0, 'acc': 80.0}, 'goal, ticks and numbers, only sane ones: ' + json.dumps(r))
r = q("""select public.lc174_put('{"base": {"n": 99, "err": 0}, "cur": {"n": 9, "err": 2}}')""", U1); ok(r['base']['n'] == 20 and r['cur']['n'] == 9 and r['done'] == {'1a': '2026-12-26'}, 'the numbers from before the start are written once; what was ticked stays')
ok(q("""select public.lc174_put('{"goal": "rich"}')""", U1)['error'] == 'goal', 'only the four goals')
U2 = PG("select id::text from auth.users where id <> '%s' and id <> '%s' order by email limit 1" % (U1, OWN)); ok(U2 is not None and q("""select public.lc174_put('{"goal": "plan"}')""", U2)['error'] == 'no_month' and q("select public.lc174_get()", U2)['goal'] == '', 'somebody else has his own, or nothing')
ok('_error' in q("select * from public.lc174_months", U1) and '_error' in q("select public._lc174_span('%s')" % E1, U1) and '_error' in q("select public.lc174_tick()", U1), 'the table and the helpers stay on the server')

# Kyenzo's list
r = q("select public.lc174_admin()", OWN); x = [y for y in r['rows'] if y['email'] == E1][0]; ok(r['ok'] and x['goal'] == 'endgame' and x['ticks'] == 1 and x['base']['n'] == 20 and x['kind'] == 'month', 'the owner sees the goal, the steps and the numbers'); ok('_error' in q("select public.lc174_admin()", U1), 'a member does not')

# the messages: never two in three days, never twice, never at the wrong moment
told = lambda: PG("select coalesce(json_agg(json_build_array(subject, body, href)), '[]'::json) from public.t_told where uid = '%s'" % U1)
at = lambda d, n=31: PG("update public.licenses set created_at = now() - interval '%s days', expires_at = now() + interval '%s days' where license_key = 'LC-M'" % (d, n - d))
PG("delete from public.t_told"); PG("select public.lc174_tick()"); ok(told() == [], 'a goal is picked and it is day 6: no message')
PG("update public.lc174_months set goal = '', told = '{}' where uid = '%s'" % U1); PG("select public.lc174_tick()"); PG("select public.lc174_tick()"); t = told(); ok(len(t) == 1 and 'Pick ONE goal' in t[0][1] and t[0][2] == '#my-month', 'no goal on day 6: one message, once')
at(14); PG("update public.lc174_months set goal = 'opening' where uid = '%s'" % U1); PG("select public.lc174_tick()"); ok(len(told()) == 1, 'not two in three days'); PG("update public.lc174_months set told = jsonb_build_object('goal', (current_date - 8)::text) where uid = '%s'" % U1); PG("select public.lc174_tick()"); t = told(); ok(len(t) == 2 and 'an opening you trust' in t[1][1], 'halfway, with the goal in it')
at(26); PG("update public.lc174_months set told = told || jsonb_build_object('half', (current_date - 12)::text) where uid = '%s'" % U1); PG("select public.lc174_tick()"); t = told(); ok(len(t) == 3 and 'before and after' in t[2][1], 'the last week: the numbers are ready'); ok(not any('€' in x[1] or 'year' in x[1] for x in t), 'none of them sells')
at(60); PG("update public.licenses set expires_at = now() + interval '4 days' where license_key = 'LC-M'"); PG("update public.lc174_months set told = '{}' where uid = '%s'" % U1); PG("select public.lc174_tick()"); ok(len(told()) == 3, 'a later month: quiet')

# they stop and come back, and an account that is gone
clear(); lic('LC-NEW', 2, '-1 day', '30 days'); PG("update public.lc174_months set started_at = now() - interval '90 days' where uid = '%s'" % U1); r = q("select public.lc174_get()", U1); ok(r['goal'] == '' and r['done'] == {} and r['base'] is None, 'back after a break: a new month starts clean')
PG("insert into public.lc174_months (uid, goal, done, base) values ('99999999-9999-4999-8999-999999999999', 'plan', '{\"1a\": \"2026-12-01\"}', '{\"n\": 5}')"); PG("select public.lc174_tick()"); ok(PG("select goal = '' and done = '{}' and base is null from public.lc174_months where uid = '99999999-9999-4999-8999-999999999999'") == 't', 'an account that is gone keeps nothing')
print('%d passed, %d failed' % (H['P'], H['F'])); raise SystemExit(1 if H['F'] else 0)
