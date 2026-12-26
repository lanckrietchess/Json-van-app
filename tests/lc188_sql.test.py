#!/usr/bin/env python3
"""PostgreSQL test for sql/20270102100000_lc188_today.sql (LC188, 9.135.0), on the chain of tests/lc187_sql.test.py.
Days and weeks: one row per person and day / week, a guest's days move to the account at the first sign-in, cleaned words, unknown answers empty, strangers and wrong
weeks refused. lc188_person: only for who may see the workspace, with the weeks, the days, the lessons and the newest schedule. The messages: day 3 / 10 / 21 of a first
month, a new hundred (never the same twice, never a lower one), a year that renews; once each, one automatic message a day, not within six hours of a real message,
never to the owner or a tester, a text he switched off stays away. A month of silence = one draft, not after a no, not beside another draft, not twice. The mails after
a purchase: three for Pro, two for the book, once per address, a late one is dropped. Who may call what; the texts are his, never "lifetime".
Run: python3 tests/lc188_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc187_sql.test.py'), encoding='utf-8').read()
g = {'__file__': os.path.join(ROOT, 'tests', 'lc187_sql.test.py'), '__name__': 'lc188'}
exec(compile(src[:src.index('# ================= 1. a lesson')].replace("DB = 'lc187'", "DB = 'lc188'").replace("'__name__': 'lc187'", "'__name__': 'lc188'"), 'lc187-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, U1, U2, WS, lead, thread = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1', 'U2', 'WS', 'lead', 'thread'])
s = lambda t: t.replace("'", "''")
has = lambda t: PG("select count(*) from pg_tables where schemaname = 'public' and tablename = '%s'" % t) == 1
# what this file reads and the chain does not have: the smallest version of it
for t, ddl in {'licenses': "create table public.licenses (license_key text, email text, tier int, revoked boolean default false, status text default 'active', source text default 'stripe', created_at timestamptz default now(), expires_at timestamptz)",
               'lc59_links': "create table public.lc59_links (user_id uuid primary key, email text, site text, uname text, start_rating int, last_rating int, peak_rating int, linked_at timestamptz default now(), last_at timestamptz default now())",
               'lc150_plans': "create table public.lc150_plans (id bigserial primary key, who text, token text, uid uuid, device text, plan jsonb, wps text default '', at timestamptz default now())",
               'lc170_out': "create table public.lc170_out (id bigserial primary key, to_email text not null, subject text not null, body text not null, href text not null default '', label text not null default '', created_at timestamptz not null default now(), next_at timestamptz not null default now(), sent_at timestamptz, tries int not null default 0, error text)"}.items():
    if not has(t): apply(t, ddl)
    else:   # the chain has a smaller version of it
        for c in ddl[ddl.index('(') + 1:ddl.rindex(')')].split(', '): apply(t + ' ' + c.split(' ')[0], 'alter table public.%s add column if not exists %s' % (t, c.replace(' primary key', '').replace('bigserial', 'bigint').replace(' not null', '')))
apply('stubs', """
create or replace function public.lc7_rate_ok(p_action text, p_key text, p_max int, p_window interval) returns boolean language sql as $$ select true $$;
create or replace function public._lc139_admin_email(p_email text) returns boolean language sql stable as $$ select false $$;
create table if not exists public.t_sales (email text, kind text, at timestamptz default now());
create or replace function public._lc137_sales() returns table(email text, kind text, at timestamptz, cents int, ref text) language sql stable as $$ select email, kind, at, 0, '' from public.t_sales $$;
create or replace function public._lc171_mail_ok(p text) returns boolean language sql immutable as $$ select coalesce(p ~ '^[^@[:space:]]+@[^@[:space:]]+[.][a-z]+$', false) $$;
create table if not exists public.t_span (email text primary key, j jsonb);
create or replace function public._lc174_span(p_email text) returns jsonb language sql stable as $$ select j from public.t_span where email = lower(p_email) $$;""")
apply('lc188', S('20270102100000_lc188_today.sql')); apply('lc188 again', S('20270102100000_lc188_today.sql'))
e_of = lambda u: PG("select email from auth.users where id = '%s'" % u)
msgs = lambda u: PG("select coalesce(json_agg(json_build_object('b', body, 'k', kind, 'c', cta) order by id), '[]') from public.lc72_msgs where user_id = '%s'" % u)
def quiet(u): PG("update public.lc72_msgs set created_at = now() - interval '2 days' where user_id = '%s'" % u)
def run(f):
    r = PG('select public.%s()' % f); assert not (isinstance(r, dict) and '_error' in r), f + ': ' + str(r)[:400]; return r
DV, DV2 = 'd-aaaaaaaaaaaaaaaa1', 'd-bbbbbbbbbbbbbbbb2'
if os.environ.get('SHOW'): print(PG("select public.lc188_day_put('%s', 2)" % DV))

# ================= 1. days and weeks =================
ok(PG("select public.lc188_day_put('%s', 2)" % DV)['ok'] and PG("select public.lc188_day_put('%s', 1)" % DV)['ok'] and PG("select json_agg(parts) from public.lc188_days") == [2], 'one row a day, the best session of the day counts')
ok(PG("select public.lc188_day_put('x', 2)")['error'] == 'device', 'no device and no account = refused')
r = q("select public.lc188_day_put('%s', 3)" % DV, U1)
ok(r['ok'] and PG("select json_agg(json_build_array(who, parts)) from public.lc188_days") == [['u:' + U1, 3]], 'the first sign-in takes the days of this device along ' + str(r))
ok(PG("select public.lc188_week_put('%s', '2026-W52', 'up', '', 'M', '  I look <b>first</b>  at their move ', 3)" % DV2)['ok'] and PG("select goal || '|' || went || '|' || cost || '|' || n from public.lc188_weeks") == 'I look bfirst/b at their move|up|M|3', 'the week is kept, cleaned')
ok(PG("select public.lc188_week_put('%s', '2026-W52', 'sideways', 'maybe', 'Z', 'x', 99)" % DV2)['ok'] and PG("select '[' || went || kept || cost || n || ']' from public.lc188_weeks") in ('[7]', [7]), 'an answer that does not exist stays empty, seven days at most')
ok(PG("select public.lc188_week_put('%s', '1999-W99', 'up', '', '', '', 1)" % DV2)['error'] == 'bad', 'a week that cannot be is refused')
A = lead('priya_ig', 'Priya Sharma'); PG("update public.smm_leads set app_email = '%s' where id = '%s'" % (e_of(U1), A))
q("select public.lc188_week_put('%s', '2026-W51', 'down', '', 'T', 'I use my time', 1)" % DV, U1); q("select public.lc188_week_put('%s', '2026-W52', '', 'some', 'T', 'I use my time', 2)" % DV, U1)
PG("insert into public.lc150_plans (who, uid, plan) values ('u', '%s', '{\"points\": [{\"k\": \"T\"}], \"analysed\": 40}')" % U1)
P = q("select public.lc188_person('%s', '%s', '')" % (WS, A), OWN)
ok(P.get('ok') and [w['week'] for w in P['weeks']] == ['2026-W52', '2026-W51'] and P['weeks'][0]['kept'] == 'some' and P['days'] == 1 and P['plan']['analysed'] == 40, 'what holds this person back, for Kyenzo ' + json.dumps(P)[:200])
ok(q("select public.lc188_person('%s', '%s', '')" % (WS, A), U2)['error'] == 'not_allowed', 'and for nobody else')

# ================= 2. the messages =================
def lic(u, days, first=True, kind='month', ends=30, src_='stripe'):
    e = e_of(u); PG("delete from public.licenses where email = '%s'" % e)
    PG("insert into public.licenses (license_key, email, tier, revoked, source, created_at, expires_at) values ('K-%s', '%s', 2, false, '%s', now() - interval '%d days', now() + interval '%d days')" % (u[-4:], e, src_, days, ends))
    PG("insert into public.t_span values (lower('%s'), json_build_object('kind', '%s', 'first', %s, 'start', now() - interval '%d days')) on conflict (email) do update set j = excluded.j" % (e, kind, str(first).lower(), days))
lic(U1, 1); r = run('_lc188_members'); ok(r == 0, 'nothing on the first days ' + str(r)[:300])
lic(U1, 3); n = run('_lc188_members'); m = msgs(U1)
ok(n == 1 and 'One session done' in m[-1]['b'] and m[-1]['k'] == 'auto' and m[-1]['c']['href'] == '#community' and '{' not in m[-1]['b'], 'day three, with what they did ' + m[-1]['b'][:90])
quiet(U1); ok(run('_lc188_members') == 0, 'never twice')
lic(U1, 10); PG("update public.lc188_said set ref = (now() - interval '10 days')::date::text where event = 'pro3'")
PG("select public._lc72_post('%s', false, 'chat', 'How do I undo a move?', null, 'Priya')" % U1); ok(run('_lc188_members') == 0, 'not in the middle of a conversation')
quiet(U1); ok(run('_lc188_members') == 1 and 'Ten days in' in msgs(U1)[-1]['b'] and msgs(U1)[-1]['c'] is None, 'day ten: what is missing')
lic(U1, 21); ok(run('_lc188_members') == 0, 'one automatic message a day at most')
quiet(U1); PG("update public.lc188_texts set on_ = false where event = 'pro21'"); ok(run('_lc188_members') == 0, 'a message he switched off stays away')
PG("update public.lc188_texts set on_ = true where event = 'pro21'"); ok(run('_lc188_members') == 1 and 'Wall of Love' in msgs(U1)[-1]['b'], 'day twenty-one: before and after')
quiet(U1); lic(U1, 10, first=False); ok(run('_lc188_members') == 0, 'not in a second month')
def elo(u, start, last, peak): PG("insert into public.lc59_links (user_id, email, site, uname, start_rating, last_rating, peak_rating, linked_at, last_at) values ('%s', lower('%s'), 'chesscom', 'n%s', %d, %d, %d, now() - interval '20 days', now()) on conflict (user_id) do update set start_rating = excluded.start_rating, last_rating = excluded.last_rating, peak_rating = excluded.peak_rating, last_at = now()" % (u, e_of(u), u[-4:], start, last, peak))
elo(U1, 1040, 1104, 1104); ok(run('_lc188_peaks') == 1 and msgs(U1)[-1]['b'].startswith('1104. Congratulations') and '64 Elo more' in msgs(U1)[-1]['b'], 'a new hundred ' + msgs(U1)[-1]['b'][:120])
quiet(U1); elo(U1, 1040, 1112, 1112); ok(run('_lc188_peaks') == 0, 'the same hundred only once')
elo(U1, 1040, 1205, 1230); ok(run('_lc188_peaks') == 0, 'not below their best')
elo(U1, 1040, 1231, 1231); ok(run('_lc188_peaks') == 1, 'the next hundred again')
quiet(U1); elo(U1, 1240, 1250, 1250); PG("update public.lc188_said set ref = '1100' where event = 'peak'"); ok(run('_lc188_peaks') == 0, 'ten points above the start is no milestone')
lic(U1, 335, first=False, kind='year', ends=28); ok(run('_lc188_renewals') == 1 and 'renews on' in msgs(U1)[-1]['b'] and '{date}' not in msgs(U1)[-1]['b'], 'a year that renews is told a month before ' + msgs(U1)[-1]['b'][:60])
quiet(U1); ok(run('_lc188_renewals') == 0, 'and once')
lic(U1, 335, first=False, kind='year', ends=28, src_='admin'); PG("update public.lc188_said set ref = 'x' where event = 'renew30'"); ok(run('_lc188_renewals') == 0, 'a year he gave away renews nothing')
PG("create or replace function public._lc139_admin_email(p_email text) returns boolean language sql stable as $$ select lower(p_email) = lower('%s') $$" % e_of(U1))
quiet(U1); lic(U1, 3); PG("update public.lc188_said set ref = 'y' where event = 'pro3'"); ok(run('_lc188_members') == 0, 'never to the owner or a tester')

# ================= 3. a month of silence =================
def silent(h, name, days, me='Did it help?', them='Yes a bit', tag=''):
    l = lead(h, name); thread(l, [['in', them, days * 1440 + 60], ['out', me, days * 1440]]) if False else None
    PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, at, origin) values ('%s', '%s', 'in', '%s', now() - interval '%d days', 'api'), ('%s', '%s', 'out', '%s', now() - interval '%d days', 'api')" % (WS, l, them, days + 1, WS, l, me, days))
    PG("update public.smm_drafts set status = 'discarded' where lead_id = '%s'" % l)
    if tag: PG("update public.smm_leads set tags = array_append(coalesce(tags, '{}'), '%s') where id = '%s'" % (tag, l))
    return l
B = silent('ravi', 'Ravi K', 33); C = silent('no_thanks', 'Tom', 33, tag='opt_out'); D = silent('fresh', 'Ann', 9); F = silent('waits', 'Bea', 33)
PG("insert into public.smm_drafts (workspace_id, lead_id, kind, body) values ('%s', '%s', 'reply', 'x')" % (WS, F))
pend = lambda l: PG("select coalesce(json_agg(body), '[]') from public.smm_drafts where lead_id = '%s' and status = 'pending'" % l)
n = run('_lc188_back'); ok(pend(B) == ['Hey Ravi, it has been a month. What Elo are you at now?'] and pend(C) == [] and pend(D) == [] and pend(F) == ['x'], 'a month of silence = one short question as a draft; not after a no, not too early, not beside another draft ' + str(n))
PG("update public.smm_drafts set status = 'discarded' where lead_id = '%s'" % B); run('_lc188_back'); ok(pend(B) == [], 'and never again')

# ================= 4. the mails after a purchase =================
PG("insert into public.t_sales values ('buyer@x.be', 'pro', now()), ('reader@x.be', 'book', now()), ('old@x.be', 'pro', now() - interval '9 days')")
run('_lc188_mails'); run('_lc188_mails')
M = PG("select json_agg(json_build_array(to_email, subject, round(extract(epoch from next_at - now()) / 86400)) order by to_email, next_at) from public.lc170_out")
ok(M == [['buyer@x.be', 'Your Pro is open', 0], ['buyer@x.be', 'Fifteen minutes is enough', 2], ['buyer@x.be', 'Your first week, in numbers', 6], ['reader@x.be', 'Your book is ready', 0], ['reader@x.be', 'The page that is only for readers', 4]], 'three for Pro, two for the book, once ' + str(M))
PG("update public.lc170_out set next_at = now() - interval '6 days' where subject = 'Your Pro is open'"); run('_lc188_mails'); ok(PG("select json_agg(tries) from public.lc170_out where subject = 'Your Pro is open'") == [9], 'a welcome that would come days too late is dropped')
T = PG('select public.lc188_tick()'); ok(isinstance(T, dict) and 'mails' in T and not any(isinstance(v, str) for v in T.values()), 'the hourly run ' + str(T))

# ================= 5. who may what =================
anon = lambda f: PG("select case when has_function_privilege('anon', 'public.%s', 'execute') then 1 else 0 end" % f) == 1
ok(anon('lc188_day_put(text, int)') and anon('lc188_week_put(text, text, text, text, text, text, int)') and not any(anon(f) for f in ['lc188_tick()', '_lc188_say(uuid, text, text, jsonb)', '_lc188_mail(text, text, interval)', 'lc188_person(uuid, uuid, text)', 'lc188_texts_get()', 'lc188_texts_save(text, boolean, text)']), 'a guest may only store the own day and week')
ok(not any(PG("select case when has_table_privilege('%s', 'public.%s', 'select') then 1 else 0 end" % (r, t)) == 1 for r in ('anon', 'authenticated') for t in ('lc188_days', 'lc188_weeks', 'lc188_said', 'lc188_texts')), 'no table can be read from the outside')
ok(q("select public.lc188_texts_get()", U2)['error'] == 'not_allowed' and len(q("select public.lc188_texts_get()", OWN)['texts']) == 11, 'the texts are his')
ok(q("select public.lc188_texts_save('pro10', true, 'You get lifetime access here')", OWN)['error'] == 'text' and q("select public.lc188_texts_save('pro10', true, 'What do you miss, {name}?')", OWN)['ok'], 'his own words, never "lifetime"')
apply('lc188 a third time', S('20270102100000_lc188_today.sql')); ok(PG("select body from public.lc188_texts where event = 'pro10'") == 'What do you miss, {name}?', 'and they stay when the file runs again')
R = g
while 'P' not in R or 'F' not in R: R = R['g']
print('lc188_sql: %d passed, %d failed' % (R['P'], R['F']))
raise SystemExit(1 if R['F'] else 0)
