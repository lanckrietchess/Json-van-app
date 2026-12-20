#!/usr/bin/env python3
"""PostgreSQL test for LC151 (9.116.0), on the SQL chain of tests/lc150_sql.test.py: a business partner (save, his short link, his
lc73 row, his community), arriving through his link (first touch wins, existing members stay Kyenzo's, the partner himself never
becomes his own student, the account fills the device row), every payment of a student in the ledger at the share of that moment
(after the fee, only the products of the deal, inside the months, refunds turned back, a rule change never re-prices a row, payments
of other people never counted), payouts and the balance, the dashboards (the partner only his own, no e-mail addresses), messages to
his students (signed-in only, limits), the community list (his community only for him, his students and the owner; posts guarded),
the Content Studio scoped to his students, and who may call what. Run: python3 tests/lc151_sql.test.py (PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc150_sql.test.py')).read()
setup = src[:src.index("# ================= 1. history =================")]
g = {'__file__': os.path.join(ROOT, 'tests', 'lc150_sql.test.py'), '__name__': 'lc151'}
exec(compile(setup.replace("DB = 'lc150'", "DB = 'lc151'"), 'lc150-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, U1, U2 = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1', 'U2'])
G = g['g']['g']
P1, ST1, ST2, OLD = '00000000-0000-0000-0000-0000000001b1', '00000000-0000-0000-0000-0000000001c1', '00000000-0000-0000-0000-0000000001c2', '00000000-0000-0000-0000-0000000001c3'
apply('stubs', """
create table if not exists public.lc73_partners (email text primary key, name text not null default '', codes text[] not null default '{}', created_at timestamptz not null default now());
create table if not exists public.lc73_links (code text primary key, platform text not null default 'other', label text not null default '', dest text not null default '/', partner_email text not null default '', active boolean not null default true, created_at timestamptz not null default now());
create table if not exists public.lc73_hits (id bigserial primary key, day date not null default current_date, kind text not null, code text not null default '', utm_source text not null default '', device text not null default '', created_at timestamptz not null default now());
create table if not exists public.lc73_attrib (user_id uuid primary key, email text not null default '', code text not null default '', utm_source text not null default '', utm_medium text not null default '', utm_campaign text not null default '', ref text not null default '', device text not null default '', first_at timestamptz, created_at timestamptz not null default now());
create table if not exists public.lc73_sub_events (id bigserial primary key, kind text not null, email text not null default '', amount_cents int not null default 0, ref text not null default '', created_at timestamptz not null default now());
create table if not exists public.lc73_trials (session_id text primary key, email text);
create table if not exists public.lc65_communities (code text primary key, name text not null, partner text);
insert into public.lc65_communities values ('main', 'Lanckriet Chess', null) on conflict do nothing;
create table if not exists public.lc65_members (user_id uuid primary key, name text not null default 'Member', updated_at timestamptz not null default now());
create table if not exists public.lc65_posts (id bigserial primary key, community text not null default 'main', category text not null default 'general', user_id uuid not null, title text, body text, created_at timestamptz default now());
create table if not exists public.lc65_dms (id bigserial primary key, from_id uuid not null, to_id uuid not null, body text not null, read boolean not null default false, created_at timestamptz not null default now());
create or replace function public.lc65_c39_list(p_a jsonb) returns jsonb language sql as $$ select '{}'::jsonb $$;
create schema if not exists arena;
create table if not exists arena.lc34_pro_sales (session_id text primary key, email text, plan text, amount_cents int, status text, device text, created bigint, paid_at bigint, tier smallint);
alter table public.lc45_payment_events add column if not exists session_id text, add column if not exists kind text, add column if not exists product text, add column if not exists tier text, add column if not exists device text;
alter table auth.users add column if not exists last_sign_in_at timestamptz;
""")
PG("insert into auth.users(id, email, created_at) values ('%s','coach.pete@x.be', now()), ('%s','stu1@x.be', now()), ('%s','stu2@x.be', now()), ('%s','old@x.be', now() - interval '30 days')" % (P1, ST1, ST2, OLD))
PG("insert into public.lc73_links (code, platform, label) values ('igb', 'instagram', 'Instagram bio') on conflict do nothing")
apply('lc151', S('20261219100000_lc151_partners_split.sql'))
apply('lc151 again', S('20261219100000_lc151_partners_split.sql'))

# ================= 1. the owner makes a partner =================
r = q("""select public.lc151_partner_save('{"slug": "pete", "email": "Coach.Pete@x.be", "name": "Coach Pete", "share_pct": 50, "fee_pct": 0, "products": ["pro", "vip", "book", "bogus"]}')""", OWN)
ok(r.get('ok') and r.get('created'), 'the owner makes a partner: %s' % r)
ok(PG("select email || '|' || array_to_string(products, ',') from public.lc151_partners where slug = 'pete'") == 'coach.pete@x.be|book,pro,vip', 'e-mail lower case, unknown products dropped')
ok(PG("select partner_email from public.lc73_links where code = 'pete'") == 'coach.pete@x.be', 'his short link /l/pete belongs to him')
ok(PG("select array_to_string(codes, ',') from public.lc73_partners where email = 'coach.pete@x.be'") == 'pete', 'his analytics row with his code')
ok(PG("select partner from public.lc65_communities where code = 'pete'") == 'coach.pete@x.be', 'his community')
ok(q("""select public.lc151_partner_save('{"slug": "igb", "email": "z@x.be", "name": "Z"}')""", OWN).get('error') == 'code_taken', "a code Kyenzo already uses (igb) cannot become a partner's")
ok(q("""select public.lc151_partner_save('{"slug": "pete2", "email": "coach.pete@x.be", "name": "P2"}')""", OWN).get('error') == 'email_taken', 'one partner per e-mail')
ok('_error' in q("""select public.lc151_partner_save('{"slug": "evil", "email": "e@x.be", "name": "E"}')""", U1), 'a member cannot make a partner')
r = q("select public.lc151_me()", P1)
ok(r.get('partner', {}).get('slug') == 'pete', 'the partner signs in: lc151_me says partner: %s' % r)

# ================= 2. students through his link =================
r = q("select public.lc151_join('dev-stu1aaaaaaa', 'pete', true)", None, 'anon')
ok(r.get('ok') and r.get('joined') and r.get('partner') == 'Coach Pete', 'a new device through /l/pete is his student: %s' % r)
r = q("select public.lc151_join('dev-stu1aaaaaaa', 'pete', true)", ST1)
ok(r.get('joined'), 'signing in on that device: the account and e-mail fill the same row')
ok(PG("select count(*) || '|' || (uid is not null)::text || '|' || coalesce(email, '') from public.lc151_students where device = 'dev-stu1aaaaaaa' group by uid, email") == '1|true|stu1@x.be', 'one row: device, account, e-mail')
ok(q("select public.lc151_join('dev-otherbbbbb', 'pete', false)", None, 'anon').get('error') == 'not_first', 'not the first source of this device: not his')
ok(q("select public.lc151_join('dev-oldmemberx', 'pete', true)", OLD).get('error') == 'existing_member', 'an account older than 2 days stays Kyenzo’s')
ok(q("select public.lc151_join('dev-petehimself', 'pete', true)", P1).get('error') == 'self', 'the partner never becomes his own student')
ok(q("select public.lc151_join('dev-xxxxxxxxxx', 'nope', true)", None, 'anon').get('error') == 'unknown', 'an unknown code')
q("""select public.lc151_partner_save('{"slug": "anna", "email": "anna.coach@x.be", "name": "Anna"}')""", OWN)
r = q("select public.lc151_join('dev-stu1aaaaaaa', 'anna', true)", ST1)
ok(r.get('other') and not r.get('joined'), 'first touch wins: a later partner link never moves the student')
# a sign-up attributed by lc73 to his code
PG("insert into public.lc73_attrib (user_id, email, code, device) values ('%s', 'stu2@x.be', 'pete', 'dev-stu2ccccccc')" % ST2)
ok(PG("select partner || '|' || via from public.lc151_students where uid = '%s'" % ST2) == 'pete|attrib', 'a new sign-up attributed to his code (lc73) is his student')
PG("insert into public.lc73_attrib (user_id, email, code) values ('%s', 'old@x.be', 'pete')" % OLD)
ok(PG("select count(*) from public.lc151_students where uid = '%s'" % OLD) in ('0', 0), 'an old account attributed later stays Kyenzo’s')

# ================= 3. the ledger =================
PG("insert into arena.lc34_pro_sales values ('cs_1', 'stu1@x.be', 'yearly', 19950, 'paid', 'dev-stu1aaaaaaa', 0, (extract(epoch from now()) * 1000)::bigint, 2)")
PG("insert into public.lc45_payment_events (session_id, kind, tier, status, email, amount_cents, device) values ('pl_1', 'pay', 'ebook', 'done', '', 999, 'dev-stu1aaaaaaa')")
PG("insert into public.lc45_payment_events (session_id, kind, tier, status, email, amount_cents) values ('pl_tok', 'pack', '', 'done', 'stu2@x.be', 1999)")
PG("insert into public.lc73_sub_events (kind, email, amount_cents, ref) values ('renewal', 'stu2@x.be', 3900, 'in_1')")
PG("insert into arena.lc34_pro_sales values ('cs_other', 'someone@x.be', 'yearly', 19950, 'paid', 'dev-nobody0000', 0, (extract(epoch from now()) * 1000)::bigint, 2)")
PG("insert into arena.lc34_pro_sales values ('cs_before', 'stu2@x.be', 'yearly', 19950, 'paid', '', 0, (extract(epoch from now() - interval '5 days') * 1000)::bigint, 2)")
PG("select public._lc151_refresh()")
rows = PG("select string_agg(ref || '=' || product || ':' || cents || '/' || share_cents, ',' order by ref) from public.lc151_ledger")
ok(rows == 'app:cs_1=pro:19950/9975,link:pl_1=book:999/500,sub:renewal:in_1=pro:3900/1950', 'his students’ payments at 50 %% (Pro by e-mail, the book by device, the renewal); tokens not in his deal, other people and a payment before joining not counted: %s' % rows)
PG("select public._lc151_refresh()")
ok(PG("select count(*) from public.lc151_ledger") in ('3', 3), 'a second run books nothing twice')
q("""select public.lc151_partner_save('{"slug": "pete", "email": "coach.pete@x.be", "name": "Coach Pete", "share_pct": 40, "fee_pct": 3, "fee_cents": 25, "products": ["pro", "vip", "book", "tokens"]}')""", OWN)
PG("select public._lc151_refresh()")
ok(PG("select share_cents from public.lc151_ledger where ref = 'app:cs_1'") in ('9975', 9975), 'a rule change never re-prices a booked row')
ok(PG("select fee_cents || '/' || base_cents || '/' || share_cents from public.lc151_ledger where ref = 'link:pl_tok'") == '85/1914/766', 'a new row: the new share (40 %%) after the fee (3 %% + €0.25), tokens now in the deal')
PG("update public.lc45_payment_events set status = 'refunded' where session_id = 'pl_1'")
PG("select public._lc151_refresh()")
ok(PG("select status from public.lc151_ledger where ref = 'link:pl_1'") == 'refunded', 'a refund turns the row back')
r = q("select public.lc151_payout_add('pete', 5000, 'bank transfer December', null)", OWN)
ok(r.get('ok') and r['totals']['balance_cents'] == 9975 + 1950 + 766 - 5000, 'payout booked, balance = share - payouts: %s' % r.get('totals'))
ok('_error' in q("select public.lc151_payout_add('pete', 5000, 'x', null)", P1), 'a partner cannot book his own payout')

# ================= 4. the dashboards =================
d = q("select public.lc151_dashboard(null)", P1)
ok(d.get('ok') and d['partner']['slug'] == 'pete' and d['totals']['students'] == 2 and d['totals']['paying'] == 2, 'the partner sees his own dashboard: %s' % d.get('totals'))
ok(d['partner'].get('email') is None and all(s.get('email') is None for s in d['students']) and 'stu1' not in json.dumps(d), 'no e-mail addresses for the partner')
ok(q("select public.lc151_dashboard('anna')", P1)['partner']['slug'] == 'pete', 'a partner asking for another partner gets his own')
d = q("select public.lc151_dashboard('pete')", OWN)
ok(d['admin'] and d['partner']['email'] == 'coach.pete@x.be' and any(s.get('email') == 'stu1@x.be' for s in d['students']), 'the owner sees the e-mail addresses')
ok(any(l['code'] == 'pete' for l in d['links']), 'his links on the dashboard')
ok('_error' in q("select public.lc151_dashboard('pete')", U1), 'a member is refused')
L = q("select public.lc151_partners_list()", OWN)
ok(L.get('ok') and len(L['partners']) == 2, 'the owner’s list of partners')

# ================= 5. messages =================
r = q("select public.lc151_message(null, null, 'Hi all, new lesson is up!')", P1)
ok(r.get('ok') and r['sent'] == 2, 'a message to all his signed-in students: %s' % r)
ok(PG("select count(*) from public.lc65_dms where from_id = '%s'" % P1) in ('2', 2), 'two direct messages')
q("select public.lc151_message(null, null, 'second')", P1)
ok(q("select public.lc151_message(null, null, 'third')", P1).get('error') == 'slow_down', 'two messages to everyone a day at most')
ok(q("select public.lc151_message(null, null, 'x')", P1).get('error') == 'length', 'too short')
ok('_error' in q("select public.lc151_message('pete', null, 'hello there')", U1), 'a member cannot message his students')

# ================= 6. the communities =================
ok(str(PG("select set_config('test.uid','%s',false) || ':' || public._lc151_comm_ok('pete')::text" % ST1)).endswith(':true'), 'his student sees his community')
ok(str(PG("select set_config('test.uid','%s',false) || ':' || public._lc151_comm_ok('pete')::text" % U1)).endswith(':false'), 'someone else does not')
ok(str(PG("select set_config('test.uid','%s',false) || ':' || public._lc151_comm_ok('pete')::text" % P1)).endswith(':true'), 'the partner does')
r = q("select public.lc65_c39_list('{}')", U1)
ok([c['code'] for c in r['communities']] == ['main'], 'the community list of someone else: only main: %s' % r)
r = q("select public.lc65_c39_list('{}')", ST1)
ok(sorted(c['code'] for c in r['communities']) == ['main', 'pete'], 'his student: main and his community')
e = PG("select set_config('test.uid','%s',false); insert into public.lc65_posts (community, user_id, title, body) values ('pete', '%s', 't', 'b')" % (U1, U1))
ok('not_in_community' in str(e) or PG("select count(*) from public.lc65_posts where user_id = '%s'" % U1) in ('0', 0), 'a post in his community by someone else is refused')

# ================= 7. the Content Studio, scoped =================
PG("insert into public.lc150_plans (who, uid, device, plan, wps) values ('u:%s', '%s', 'dev-stu1aaaaaaa', '{\"wps\": [{\"k\": \"M\"}]}', 'M')" % (ST1, ST1))
PG("insert into public.lc141_consent (device, uid, master, username, dm_name, game, conversation, feedback, changed) values ('dev-stu1aaaaaaa', '%s', true, false, false, true, true, true, true) on conflict do nothing" % ST1)
Qp = q("select public.lc150_queue()", P1)
ok(Qp.get('ok') and Qp['scope'] == 'partner' and [x['ref'] for x in Qp['schedules']] == ['p:u:' + ST1], 'the partner’s Content Studio: only his student (with permission): %s' % [x['ref'] for x in Qp.get('schedules', [])])
Qo = q("select public.lc150_queue()", OWN)
ok([x['ref'] for x in Qo['schedules']] == ['p:u:' + ST1] and Qo['scope'] == 'owner', 'the owner sees it too (scope owner)')
r = q("select public.lc150_mark('p:u:%s', 'schedule', true)" % ST1, P1)
ok(r.get('ok') and PG("select count(*) from public.lc150_recorded where ref = 'pete|p:u:%s'" % ST1) in ('1', 1), 'the partner’s "recorded" is his own (does not hide it for Kyenzo)')
ok(not any('schedule' in x['recorded'] for x in q("select public.lc150_queue()", OWN)['schedules'] if x['ref'] == 'p:u:' + ST1), 'Kyenzo’s list unchanged')
ok('_error' in q("select public.lc150_queue()", U1), 'a member is still refused')

# ================= 8. grants =================
ok('_error' in q("select public._lc151_refresh()", OWN), 'the ledger refresh is not callable by anyone but the server')
ok('_error' in q("select public.lc151_dashboard(null)", None, 'anon'), 'a guest is refused')
ok(PG("select count(*) from information_schema.role_table_grants where table_name like 'lc151_%' and grantee in ('anon', 'authenticated')") in ('0', 0), 'no table grants')

# ================= LC154: Business Courses and the data levels =================
apply('lc154', S('20261220100000_lc154_business_courses_data.sql'))
apply('lc154 again', S('20261220100000_lc154_business_courses_data.sql'))
r = q("""select public.lc154_course_save('{"title": "Grow on Instagram", "descr": "Reels", "url": "https://youtu.be/x", "sort": 1}')""", OWN)
ok(r.get('ok') and r.get('id'), 'LC154: the owner adds a course: %s' % r)
cid = r.get('id')
ok(q("""select public.lc154_course_save('{"title": "Bad", "url": "javascript:alert(1)"}')""", OWN).get('error') == 'invalid', 'LC154: a javascript link is refused')
ok(q("""select public.lc154_course_save('{"title": "X"}')""", P1).get('error') == 'forbidden', 'LC154: a partner cannot add a course')
r = q("select public.lc154_courses()", P1)
ok(r.get('ok') and not r.get('admin') and len(r['courses']) == 1 and r['courses'][0].get('done_n') is None, 'LC154: the partner reads the courses, no admin counts: %s' % r)
ok(q("select public.lc154_done_set(%s, true)" % cid, P1).get('ok') and q("select public.lc154_courses()", P1)['courses'][0]['done'], 'LC154: the partner ticks done')
ok(q("select public.lc154_courses()", OWN)['courses'][0]['done_n'] == 1, 'LC154: the owner sees 1 done')
ok(q("select public.lc154_courses()", U1).get('error') == 'forbidden', 'LC154: a member who is not a partner sees nothing')
r = q("select public.lc154_data(30)", OWN)
ok(r.get('ok') and 'overall' in r and 'mine' in r and any(x['slug'] == 'pete' for x in r['partners']), 'LC154: the owner gets overall, mine and per partner: %s' % r)
ok(r['overall']['cents'] >= r['mine']['cents'], 'LC154: my data is part of overall')
ok(q("select public.lc154_data(30)", P1).get('error') == 'forbidden', 'LC154: a partner cannot read overall / other partners')
ok(q("select public.lc154_course_delete(%s)" % cid, P1).get('error') == 'forbidden' and q("select public.lc154_course_delete(%s)" % cid, OWN).get('ok'), 'LC154: only the owner deletes')

print('\n%d passed, %d failed' % (G['P'], G['F']))
raise SystemExit(1 if G['F'] else 0)
