#!/usr/bin/env python3
"""PostgreSQL test for sql/20270104100000_lc197_overview.sql (LC197, 9.138.0), on the chain of tests/lc188_sql.test.py.
Seen: one row per device, a day counts once, the country of the request, at most sixty pages, never the owner or a tester. The overview: who trained three times this
week, groups per week of arrival, countries, pages nobody opens, a logbook per sale with the last message before it, who needs a nudge (not after a fresh message of his),
remarks. A remark that is fixed is told once, in the right chat. The month: income, costs per month, year and once, what is left; the mail once a month and only when the
mailbox is set; the warning at 350 MB. Friends of the same week. Who may call what.
Run: python3 tests/lc197_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc188_sql.test.py'), encoding='utf-8').read()
g = {'__file__': os.path.join(ROOT, 'tests', 'lc188_sql.test.py'), '__name__': 'lc197'}
exec(compile(src[:src.index('# ================= 1. days and weeks')].replace("DB = 'lc188'", "DB = 'lc197'").replace("'__name__': 'lc188'", "'__name__': 'lc197'").replace("\"DB = 'lc187'\", \"DB = 'lc188'\"", "\"DB = 'lc187'\", \"DB = 'lc197'\""), 'lc188-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, U1, U2, has, e_of, msgs = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1', 'U2', 'has', 'e_of', 'msgs'])
fn = lambda f: PG("select count(*) from pg_proc where proname = '%s'" % f) > 0
for t, ddl in {'lc94_excluded': 'create table public.lc94_excluded (aid text primary key, why text, at timestamptz default now())', 'lc94_funnel': 'create table public.lc94_funnel (aid text, step text, src text, t timestamptz default now())',
               'lc65_members': "create table public.lc65_members (user_id uuid primary key, name text not null default 'Member', updated_at timestamptz not null default now())",
               'lc73_attrib': "create table public.lc73_attrib (user_id uuid primary key, email text default '', code text default '', utm_source text default '', ref text default '', device text default '', first_at timestamptz, created_at timestamptz default now())",
               'lc141_feedback': 'create table public.lc141_feedback (id bigserial primary key, device text, uid uuid, token text, improve text, content text, help text, praise text, rating int, feature text, created_at timestamptz default now())',
               'lc170_cfg': 'create table public.lc170_cfg (id int primary key default 1, ready boolean default false, how text, at timestamptz default now())'}.items():
    if not has(t): apply(t, ddl)
    else:
        for c in ddl[ddl.index('(') + 1:ddl.rindex(')')].split(', '):
            if not c.startswith('primary'): apply(t + ' ' + c.split(' ')[0], 'alter table public.%s add column if not exists %s' % (t, c.replace(' primary key', '').replace('bigserial', 'bigint').replace(' not null', '')))
apply('stubs197', """
create or replace function public._lc191_country() returns text language sql stable as $$ select coalesce(nullif(current_setting('t.country', true), ''), '') $$;
create or replace function public._lc139_admin_email(p_email text) returns boolean language sql stable as $$ select lower(p_email) = (select lower(email) from auth.users where id = '%s') $$;
create or replace function public._lc72_owner_email() returns text language sql stable as $$ select 'owner@test.be'::text $$;
create table if not exists public.t_pay (ref text, email text, device text default '', product text, cents int, at timestamptz default now(), status text default 'paid');
create or replace function public._lc151_payments() returns table(ref text, email text, device text, product text, cents int, at timestamptz, status text) language sql stable as $$ select * from public.t_pay $$;
create table if not exists public.t_tier (uid uuid primary key, tier text);
create or replace function public._lc153_tier(p uuid) returns text language sql stable as $$ select coalesce((select tier from public.t_tier where uid = p), 'free') $$;
create or replace function public._lc153_badge(p uuid) returns text language sql stable as $$ select ''::text $$;
create or replace function public._lc153_rating(p uuid) returns int language sql stable as $$ select max(last_rating) from public.lc59_links where user_id = p $$;
create table if not exists public.t_friend (a uuid, b uuid, st text);
create or replace function public._lc153_friend(x uuid, y uuid) returns text language sql stable as $$ select max(st) from public.t_friend where (a, b) in ((x, y), (y, x)) $$;
create or replace function public._lc153_allow(p uuid) returns boolean language sql stable as $$ select true $$;""" % OWN)
apply('lc197', S('20270104100000_lc197_overview.sql')); apply('lc197 again', S('20270104100000_lc197_overview.sql'))
A, B, C = 'dev-aaaaaaaaaaaaa1', 'dev-bbbbbbbbbbbbb2', 'dev-ccccccccccccc3'
seen = lambda dev, pages, u=None, c='BE': (lambda sql: q(sql, u) if u else PG(sql))("select public.lc197_seen('%s', array[%s])" % (dev, ','.join("'%s'" % p for p in pages) or "''"))
def country(c): PG("alter database lc197 set t.country = '%s'" % c)

# ================= 1. seen =================
country('BE'); r = seen(A, ['openings', 'think']); ok(r['ok'] and PG("select country || days || (opened ? 'openings')::text from public.lc197_people where aid = '%s'" % A) == 'BE1true', 'a device: the country, one day, the pages %s' % r)
seen(A, ['trim', 'BAD PAGE', '<b>']); ok(PG("select days || '-' || (select count(*) from jsonb_object_keys(opened)) from public.lc197_people where aid = '%s'" % A) == '1-3', 'the same day counts once, a strange page name is left out')
PG("update public.lc197_people set last_day = last_day - 3, first_day = first_day - 10 where aid = '%s'" % A); country(''); seen(A, ['trim']); ok(PG("select days || country from public.lc197_people where aid = '%s'" % A) == '2BE', 'another day counts, and an unknown country never wipes a known one')
country('IN'); seen(B, ['home'], U1); ok(PG("select uid::text || country from public.lc197_people where aid = '%s'" % B) == U1 + 'IN', 'signed in: the account stands with the device')
PG("insert into public.lc94_excluded (aid) values ('%s') on conflict do nothing" % C); ok(seen(C, ['home']).get('skip') and PG("select count(*) from public.lc197_people where aid = '%s'" % C) == 0, 'an owner device or a tester is left out'); ok(seen('dev-ddddddddddddd4', ['home'], OWN).get('skip'), 'and so is his own account')
ok(seen('x', ['home'])['error'] == 'device', 'no device, no row')
PG("insert into public.lc94_funnel (aid, step, src, t) values ('dev-eeeeeeeeeeeee5', 'first_open', 'ig', now() - interval '20 days') on conflict do nothing"); seen('dev-eeeeeeeeeeeee5', ['home']); ok(PG("select current_date - first_day from public.lc197_people where aid = 'dev-eeeeeeeeeeeee5'") >= 19, 'who came before the counter keeps his first day')

# ================= 2. the overview =================
ok(q('select public.lc197_overview()', U1).get('ok') is not True, 'only for him')
wk = PG("select to_char(date_trunc('week', public._lc197_today()), 'YYYY-MM-DD')")
for i in range(3): PG("insert into public.lc188_days (who, uid, day, parts) select 'u:%s', '%s', d, 3 from (select date_trunc('week', public._lc197_today())::date - 7 + %d d) x on conflict do nothing" % (U1, U1, i)); PG("insert into public.lc188_days (who, uid, day, parts) select 'u:%s', '%s', date_trunc('week', public._lc197_today())::date - 7 + %d, 3 on conflict do nothing" % (OWN, OWN, i))
PG("insert into public.lc188_days (who, device, day, parts) values ('d:%s', '%s', date_trunc('week', public._lc197_today())::date - 7, 1) on conflict do nothing" % (A, A))
o = q('select public.lc197_overview()', OWN); w = o['weeks'][-2]; ok(len(o['weeks']) == 8 and w['trained'] == 2 and w['three'] == 1, 'last week: two people trained, one of them three times, he does not count: %s' % w)
ok({x['c']: x['n'] for x in o['countries']}.get('IN') == 2 and o['now']['today'] >= 3, 'people per country and today: %s %s' % (o['countries'], o['now']))
ok(any(x['w'] and x['n'] >= 1 for x in o['groups']) and all(x['d30'] <= x['d7'] <= x['d1'] <= x['n'] for x in o['groups']), 'groups per week of arrival')
ok(o['pages']['people'] >= 3 and {x['p'] for x in o['pages']['list']} >= {'trim', 'think', 'home'} and o['pages']['since'], 'which pages were opened, by how many, since when')
ok(o['db']['mb'] >= 1 and len(o['db']['big']) == 5 and o['db']['free'] == 500, 'how full the database is')
# a logbook per sale
PG("insert into public.lc65_members (user_id, name) values ('%s', 'Priya Sharma') on conflict (user_id) do update set name = 'Priya Sharma'" % U1); PG("insert into public.lc73_attrib (user_id, email, code, first_at) values ('%s', '%s', 'reel12', now() - interval '9 days') on conflict (user_id) do update set code = 'reel12', first_at = now() - interval '9 days'" % (U1, e_of(U1)))
PG("insert into public.lc72_msgs (user_id, from_owner, kind, body, created_at) values ('%s', true, 'chat', 'This month I would work on your openings.', now() - interval '3 days'), ('%s', true, 'chat', 'Welcome!', now() + interval '1 hour')" % (U1, U1))
PG("insert into public.t_pay (ref, email, product, cents, at) values ('s1', lower('%s'), 'pro', 999, now() - interval '1 day'), ('s2', 'ghost@x.be', 'book', 999, now() - interval '2 days'), ('s3', (select lower(email) from auth.users where id = '%s'), 'pro', 999, now())" % (e_of(U1), OWN))
o = q('select public.lc197_overview()', OWN); s = o['sales']; ok(len(s) == 2 and s[0]['who'] == 'Priya' and s[0]['src'] == 'reel12' and s[0]['said'].startswith('This month') and s[0]['auto'] is False and s[0]['days'] == 8, 'a sale: who, from where, the last message before it, how many days: %s' % s[0]); ok(s[1]['who'] == 'gh…' and '@' not in json.dumps(s), 'without an account only two letters, never an address')
# who needs a nudge
PG("update public.lc197_people set last_day = public._lc197_today() - 8 where uid = '%s'" % U1); PG("insert into public.t_tier values ('%s', 'pro') on conflict (uid) do update set tier = 'pro'" % U1); PG("update public.lc72_msgs set created_at = now() - interval '9 days' where user_id = '%s'" % U1)
PG("insert into public.lc188_weeks (who, uid, week, cost, goal, n) values ('u:%s', '%s', '2026-W52', 'T', 'I use my time', 2) on conflict do nothing" % (U1, U1))
n = q('select public.lc197_overview()', OWN)['nudge']; ok(len(n) == 1 and n[0]['name'] == 'Priya' and n[0]['tier'] == 'pro' and n[0]['cost'] == 'T' and n[0]['goal'] == 'I use my time', 'a member who is quiet for eight days, with what holds him back: %s' % n)
PG("insert into public.lc72_msgs (user_id, from_owner, kind, body) values ('%s', true, 'chat', 'hey')" % U1); ok(q('select public.lc197_overview()', OWN)['nudge'] == [], 'not after a message of his of this week')
# does it work
PG("insert into public.lc59_links (user_id, email, site, uname, start_rating, last_rating, peak_rating, linked_at) values ('%s', '%s', 'chesscom', 'priya', 900, 1000, 1000, now() - interval '30 days') on conflict (user_id) do update set start_rating = 900, last_rating = 1000, linked_at = now() - interval '30 days'" % (U1, e_of(U1)))
o = q('select public.lc197_overview()', OWN)['works']; ok(o['no']['n'] == 1 and o['no']['gain'] == 100 and o['yes']['n'] == 0, 'the change of who trained and who did not: %s' % o)

# ================= 3. a remark =================
PG("insert into public.lc141_feedback (uid, improve, rating) values ('%s', 'The board is small on my phone', 3), (null, 'Dark is nice', 5)" % U1); a = q('select public.lc197_overview()', OWN)['asked']; f = next(x for x in a if 'small' in x['text']); ok(f['who'] == 'Priya' and f['can_tell'] and not next(x for x in a if 'Dark' in x['text'])['can_tell'], 'a remark, and whether he can answer')
ok(q("select public.lc197_fix(%d, 'todo', '')" % f['id'], OWN)['ok'] and q('select public.lc197_overview()', OWN)['asked'][0]['state'] == 'todo', 'working on it: first in the list'); k = len(msgs(U1))
r = q("select public.lc197_fix(%d, 'fixed', 'You told me the board was small. It is bigger now. Thank you!')" % f['id'], OWN); ok(r['told'] and len(msgs(U1)) == k + 1 and msgs(U1)[-1]['b'].startswith('You told me') and msgs(U1)[-1]['k'] == 'chat', 'fixed: the person hears it, as a message of his')
ok(q("select public.lc197_fix(%d, 'fixed', 'again')" % f['id'], OWN)['told'] is False and len(msgs(U1)) == k + 1, 'never twice'); ok(all(x['id'] != f['id'] for x in q('select public.lc197_overview()', OWN)['asked']), 'and it leaves the list'); ok(q("select public.lc197_fix(1, 'fixed', 'x')", U2).get('ok') is not True, 'nobody else may do that')

# ================= 4. the month =================
for c in ("{\"name\": \"Claude\", \"euro\": \"100\"}", "{\"name\": \"Domain\", \"euro\": \"12\", \"every\": \"year\"}", "{\"name\": \"Microphone\", \"euro\": \"80\", \"every\": \"once\"}"): ok(q("select public.lc197_cost_save('%s')" % c, OWN)['ok'], 'a cost ' + c[10:18])
ok(q("select public.lc197_cost_save('{\"name\": \"\", \"euro\": \"5\"}')", OWN)['error'] == 'bad_input' and q("select public.lc197_cost_save('{\"name\": \"x\", \"euro\": \"abc\"}')", OWN)['error'] == 'bad_input', 'an empty name or a price that is no number is refused')
ym = PG("select to_char(public._lc197_today(), 'YYYY-MM')"); m = q("select public.lc197_month('%s')" % ym, OWN); exp = PG("select sum(cents) from public.t_pay where ref in ('s1', 's2') and to_char(at at time zone 'Europe/Brussels', 'YYYY-MM') = '%s'" % ym) or 0
ok(m['month']['income'] == exp and m['month']['costs'] == 10000 + 100 + 8000 and m['month']['left'] == exp - 18100, 'income, a twelfth of a year, a single cost in its own month, what is left: %s' % {k: m['month'][k] for k in ('income', 'costs', 'left')})
ok(m['before']['month'] < ym and 'You earned €' in m['text'] and 'lifetime' not in m['text'].lower() and '@' not in m['text'], 'the text of the mail'); print('     ' + m['text'].replace('\n\n', '\n     '))
i = q('select public.lc197_overview()', OWN)['costs'][0]['id']; q("select public.lc197_cost_save('{\"id\": %d, \"stop\": true}')" % i, OWN); ok(len(q('select public.lc197_overview()', OWN)['costs']) == 2, 'a cost that stops leaves the list')
PG("create or replace function public._lc197_today() returns date language sql stable as $$ select date '2027-02-01' $$"); PG('delete from public.lc170_out')
ok('month' not in PG('select public.lc197_day()') and PG('select count(*) from public.lc170_out') == 0, 'no mailbox yet: nothing is written, and nothing is ticked off'); PG("insert into public.lc170_cfg (id, ready) values (1, true) on conflict (id) do update set ready = true")
ok(PG('select public.lc197_day()').get('month') is True and PG("select to_email || '|' || subject from public.lc170_out") == 'owner@test.be|Your month: January 2027', 'on the 1st the month before, to him'); ok('month' not in PG('select public.lc197_day()') and PG('select count(*) from public.lc170_out') == 1, 'once')
PG("create or replace function public._lc197_db() returns bigint language sql stable as $$ select 377487360::bigint $$"); ok(PG('select public.lc197_day()').get('db') is True and '360 MB' in PG("select body from public.lc170_out order by id desc limit 1"), 'a warning above 350 MB'); ok('db' not in PG('select public.lc197_day()'), 'once a week')

# ================= 5. friends of the same week =================
PG("update auth.users set created_at = now() - interval '30 days'"); PG("update auth.users set created_at = now() - interval '2 days' where id in ('%s', '%s')" % (U1, U2)); PG("insert into public.lc65_members (user_id, name) values ('%s', 'Tomas') on conflict (user_id) do update set name = 'Tomas', updated_at = now()" % U2); PG("update public.lc65_members set updated_at = now()")
r = q('select public.lc197_mates()', U1); ok([x['name'] for x in r['mates']] == ['Tomas'] and '@' not in json.dumps(r), 'somebody who started in the same week, without an address: %s' % r); PG("insert into public.t_friend values ('%s', '%s', 'friends')" % (U1, U2)); ok(q('select public.lc197_mates()', U1)['mates'] == [], 'a friend is not suggested again'); ok(q('select public.lc197_mates()').get('ok') is not True, 'only when signed in')

# ================= 6. who may call what =================
P = lambda f, r: PG("select has_function_privilege('%s', 'public.%s', 'execute')" % (r, f)) in (True, 't')
ok(P('lc197_seen(text, text[])', 'anon') and not any(P(f, 'anon') for f in ('lc197_overview()', 'lc197_fix(bigint, text, text)', 'lc197_month(text)', 'lc197_cost_save(jsonb)', 'lc197_mates()', 'lc197_day()')) and not any(P(f, 'authenticated') for f in ('lc197_day()', '_lc197_sales(int)', '_lc197_mail(text, text, text, text, text)')), 'who may call what')
ok(PG("select count(*) from pg_policies where tablename like 'lc197%'") == 0 and PG("select bool_and(relrowsecurity) from pg_class where relname in ('lc197_people', 'lc197_costs', 'lc197_sent')") in (True, 't'), 'the tables are closed'); ok(PG("select count(*) from public.lc164_list where tbl = 'lc197_people'") == 2, 'closing an account takes the rows along')
R = g
while 'P' not in R or 'F' not in R: R = R['g']
print('lc197_sql: %d passed, %d failed' % (R['P'], R['F']))
raise SystemExit(1 if R['F'] else 0)
