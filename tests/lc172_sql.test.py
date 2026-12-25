#!/usr/bin/env python3
"""PostgreSQL test for sql/20261226100000_lc172_give_access.sql (LC172): the owner gives any plan to any e-mail address. Only the owner; Pro, VIP (with its
tokens), Kids, an e-book, the Vault and tokens; months, days or a date; on top of what somebody already has; it waits for somebody without an account and says
hello at the first sign-in; a stop really stops, also on a device that has the licence; a refunded licence stops too; a paid Kids plan opens on the live table
(tier 2 and 3 only); a member who pays by card is seen as such; an address goes with its account.
Run: python3 tests/lc172_sql.test.py (needs a local PostgreSQL 16)."""
import os, json, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc171_sql.test.py')).read()
setup = src[:src.index('DEV = ')].replace("'lc171')", "'lc172')", 1).replace("DB = 'lc171'", "DB = 'lc172'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc171_sql.test.py'), '__name__': 'lc172'}
exec(compile(setup, 'lc171-setup', 'exec'), g)
apply, S, q, PG, ok, U1, U2, OWN = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'U1', 'U2', 'OWN'])
apply('live shapes 2', """
do $x$ begin alter table public.licenses add constraint licenses_tier_check check (tier in (2, 3)); exception when others then null; end $x$;
create table if not exists public.kids_subs (session_id text primary key, email text not null default '', plan text not null, amount_cents int not null default 0, status text not null default 'open', subscription_id text, customer_id text, license_key text, consent_v text, created_at timestamptz not null default now(), paid_at timestamptz, ended_at timestamptz);
create table if not exists public.lc36_token_credits (id bigserial primary key, email text, tokens int, pack text, amount_cents int, session_id text, created_at timestamptz default now(), claimed_at timestamptz, claimed_owner text);
create unique index if not exists lc36_tc_s on public.lc36_token_credits (session_id);
create table if not exists public.lc70_items (id text primary key, status text default 'live', title text, pinned boolean default false, sort int default 0); insert into public.lc70_items (id, title) values ('blueprint-2000', 'The 2000+ Blueprint') on conflict do nothing;
create table if not exists public.lc70_grants (email text, item_id text, source text, ref text default '', tokens int, amount_cents int, created_at timestamptz default now(), primary key (email, item_id));
create table if not exists public.rv_access (email text primary key, source text, session text default '', created_at timestamptz default now(), revoked_at timestamptz);
create table if not exists public.lc59_links (user_id uuid primary key, email text, site text, uname text, last_rating int);
create table if not exists public.lc151_partners (slug text primary key, email text, active boolean default true);
create or replace function public.lc70_admin_grant(p_email text, p_id text, p_on boolean) returns jsonb language plpgsql security definer set search_path = public as $$ begin perform public._lc_require_admin(); if p_on then insert into public.lc70_grants (email, item_id, source, ref) values (lower(p_email), p_id, 'owner', 'admin') on conflict do nothing; else delete from public.lc70_grants where email = lower(p_email) and item_id = p_id; end if; return '{"ok":true}'; end $$;
create or replace function public.rv_admin_grant(p_email text, p_on boolean) returns jsonb language plpgsql security definer set search_path = public as $$ begin perform public._lc_require_admin(); if p_on then insert into public.rv_access (email, source) values (lower(p_email), 'admin') on conflict (email) do update set revoked_at = null; else update public.rv_access set revoked_at = now() where email = lower(p_email); end if; return '{"ok":true}'; end $$;
insert into public.lc59_links values ('%s', 'one', 'chesscom', 'student_one', 1180) on conflict do nothing;
""" % U1)
apply('lc172', S('20261226100000_lc172_give_access.sql')); apply('lc172 again', S('20261226100000_lc172_give_access.sql'))
J = lambda o: json.dumps(o).replace("'", "''")
give = lambda who=OWN, **kw: q("select public.lc172_give('%s'::jsonb)" % J(kw), who)
who = lambda e, u=OWN: q("select public.lc172_who('%s')" % e, u)
now = lambda e: {x['what']: x for x in who(e)['now']}
log = lambda: q("select public.lc172_log(50)", OWN)['rows']
msgs = lambda uid: PG("select coalesce(jsonb_agg(jsonb_build_object('b', body, 'c', cta) order by id), '[]'::jsonb) from public.lc72_msgs where user_id = '%s' and from_owner" % uid)
T = lambda v: v in ('t', 'true', 'True', True)
E1 = PG("select lower(email) from auth.users where id = '%s'" % U1)
PG("update public.licenses set revoked = true")

# ---------- who may ----------
ok(all('_error' in x for x in (who(E1, U1), give(U1, email=E1, what='pro', months='1'), q("select public.lc172_log(5)", U1), q("select public.lc172_who('a@b.cc')", None, 'anon'), q("select email from public.lc172_given", U1), q("select public._lc172_now('a@b.cc')", U1))), 'nobody but the owner sees or gives anything')
ok(give(email='nope', what='pro', months='1')['error'] == 'bad_email' and give(email='a@b.cc', what='gold')['error'] == 'bad_what' and give(email='a@b.cc', what='pro')['error'] == 'bad_time' and give(email='a@b.cc', what='pro', until='2020-01-01')['error'] == 'bad_date' and give(email='a@b.cc', what='pro', until='2027-02-31')['error'] == 'bad_date' and give(email='a@b.cc', what='tokens', amount='0')['error'] == 'bad_amount' and give(email='a@b.cc', what='book', item='x')['error'] == 'bad_item', 'every wrong field is refused by name')
w = who('  ' + E1.upper()); ok(w['ok'] and w['account']['chess'] == {'site': 'chesscom', 'name': 'student_one', 'rating': 1180} and w['now'] == [] and w['card'] is False, 'who it is: the account, the chess name, the free plan: ' + json.dumps(w))

# ---------- Pro ----------
r = give(email=E1.upper(), what='pro', months='1', message='Have fun <b>')
ok(r['ok'] and r['given']['told'] is True and now(E1)['pro']['paid'] is False and T(PG("select abs(extract(epoch from (until - (now() + interval '1 month')))) < 60 from public.lc172_given where id = %d" % r['given']['id'])), 'a month of Pro, in small letters: ' + json.dumps(r['given']))
lic = PG("select jsonb_build_object('s', source, 't', tier, 'd', daily_tokens, 'f', flags) from public.licenses where email = '%s' and status = 'active' and not revoked" % E1); ok(lic['s'] == 'gift' and lic['t'] == 2 and lic['d'] == 10 and lic['f']['from_name'] == 'Kyenzo', 'a licence the app claims at the sign-in, from Kyenzo')
m = msgs(U1); ok(len(m) == 1 and m[0]['b'] == 'Have fun <b>' and m[0]['c']['href'] == '#system', 'his message is in the chat, once')
r2 = give(email=E1, what='pro', months='3'); ok(T(PG("select abs(extract(epoch from (until - (now() + interval '1 month' + interval '3 months')))) < 90000 from public.lc172_given where id = %d" % r2['given']['id'])) and r2['given']['told'] is False and len(msgs(U1)) == 1, 'three months more come on top; no message written, none sent')
r3 = give(email=E1, what='pro', until='2028-03-01'); ok(PG("select to_char(until at time zone 'Europe/Brussels', 'YYYY-MM-DD HH24:MI') from public.lc172_given where id = %d" % r3['given']['id']) == '2028-03-01 23:59', 'until a day: that whole day')

# ---------- VIP ----------
v = give(email='vip@example.com', what='vip', months='12'); ok(v['given']['amount'] == 7000 and now('vip@example.com')['vip'] and now('vip@example.com')['tokens']['amount'] == 7000, 'a year of VIP with its 7,000 tokens')
v2 = give(email='vip2@example.com', what='vip', months='2'); v3 = give(email='vip2@example.com', what='vip', days='7'); ok(v2['given']['amount'] == 1000 and v3['given']['amount'] is None, 'two months: 1,000 tokens; a week: none')
ok(PG("select count(*) from public.licenses where email = 'vip@example.com' and tier = 3") == 1, 'tier 3')

# ---------- book, vault, tokens ----------
give(email=E1, what='book', item='blueprint-2000'); give(email=E1, what='vault'); t = give(email=E1, what='tokens', amount='250')
n = now(E1); ok(n['book']['title'] == 'The 2000+ Blueprint' and n['vault'] and n['tokens']['amount'] == 250, 'an e-book, the Vault and 250 tokens: ' + ', '.join(sorted(n)))

# ---------- Kids: given and paid ----------
give(email='mum@example.com', what='kids', months='6'); ok(PG("select public._kids_licensed('Mum@example.com') ->> 'plan'") == 'gift', 'Kids given: open')
PG("insert into public.kids_subs (session_id, email, plan, status, until, license_key) values ('cs_k', 'dad@example.com', 'year', 'paid', now() + interval '1 year', 'kids:cs_k')"); ok(PG("select public._kids_licensed('dad@example.com') ->> 'plan'") == 'year' and now('dad@example.com')['kids']['paid'] is True, 'a paid Kids plan opens without a licence row (the live table takes no tier 1)')
PG("update public.kids_subs set status = 'refunded' where session_id = 'cs_k'"); ok(PG("select public._kids_licensed('dad@example.com')") in (None, ''), 'money back: closed'); ok(PG("select public._kids_licensed('')") in (None, ''), 'no address: nothing')

# ---------- somebody without an account ----------
w = give(email='new.player@example.com', what='pro', months='1', message='Welcome to Pro'); ok(w['account'] is None and w['given']['told'] is False and [x['state'] for x in log() if x['email'] == 'new.player@example.com'] == ['waiting'], 'no account yet: it waits')
NEWU = '00000000-0000-0000-0000-0000000000d7'; PG("insert into auth.users (id, email) values ('%s', 'New.Player@example.com')" % NEWU); m = msgs(NEWU)
ok(len(m) == 1 and m[0]['b'] == 'Welcome to Pro' and [x['state'] for x in log() if x['email'] == 'new.player@example.com'] == ['active'], 'the first sign-in: the message is there, once'); PG("insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d8', 'other@example.com')"); ok(True, 'somebody else signs up: no error')

# ---------- stopping ----------
i = r['given']['id']; KEY = PG("select license_key from public.lc172_given where id = %d" % i)
ok(T(PG("select public._lc_payload(l) ->> 'ok' from public.licenses l where license_key = '%s'" % KEY)), 'the licence works on a device')
s = q("select public.lc172_stop(%d)" % i, OWN); ok(s['ok'] and PG("select public._lc_payload(l) ->> 'error' from public.licenses l where license_key = '%s'" % KEY) == 'revoked' and q("select public.lc172_stop(%d)" % i, OWN)['error'] == 'unknown', 'stopped: also on the device that has it, once')
PG("update public.licenses set revoked = true where email = 'vip@example.com'"); ok(PG("select public._lc_payload(l) ->> 'error' from public.licenses l where email = 'vip@example.com'") == 'revoked', 'a refunded licence (revoked, status still active) stops on the device too: before, it ran on to its end date')
for k in ('book', 'vault', 'tokens', 'kids'):
    j = PG("select max(id) from public.lc172_given where what = '%s'" % k); q("select public.lc172_stop(%d)" % j, OWN)
n = now(E1); ok('book' not in n and 'vault' not in n and 'tokens' not in n and PG("select public._kids_licensed('mum@example.com')") in (None, ''), 'the book, the Vault, unclaimed tokens and Kids stop as well')

# ---------- a member who pays by card ----------
PG("insert into public.licenses (license_key, email, source, kind, tier, lifetime, expires_at, daily_tokens, flags, status, revoked) values ('LC-CARD', 'card@example.com', 'stripe', 'Pro monthly', 2, false, now() + interval '20 days', 10, '{}', 'active', false)")
ok(who('card@example.com')['card'] is True and now('card@example.com')['pro']['paid'] is True, 'paying by card is seen: the page offers to move the payment'); ok(PG("select public._lc172_paused('card@example.com', now() + interval '80 days', 'Enjoy')") in (False, 'f', 'false'), 'the pause is logged, nobody to tell yet')
x = [y for y in log() if y['what'] == 'pause'][0]; ok(x['state'] == 'moved' and q("select public.lc172_stop(%d)" % x['id'], OWN)['error'] == 'unknown', 'a moved payment has no stop button behind it')
PG("insert into public.lc151_partners values ('friend', 'friend@example.com', true)"); ok(who('friend@example.com')['partner'] is True, 'a business partner is named')

# ---------- the address goes with the account ----------
PG("delete from auth.users where id = '%s'" % NEWU); ok(PG("select public._lc172_tidy()") >= 1 and PG("select count(*) from public.lc172_given where email = 'new.player@example.com'") == 0 and PG("select count(*) from public.lc172_given where email = 'vip2@example.com'") == 2, 'an account that is gone takes its address along; somebody who never signed in keeps his gift')
H = g['g']; print('%d passed, %d failed' % (H['P'], H['F'])); raise SystemExit(1 if H['F'] else 0)
