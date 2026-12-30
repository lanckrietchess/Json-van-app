#!/usr/bin/env python3
"""PostgreSQL test for sql/20270103100000_lc191_offer.sql (LC191, 9.137.0), on the chain of tests/lc155_sql.test.py.
A fair price: the country of the request, lower prices that end on .49 or .99, one price in the EU, the normal price without a country; the signature that the payment
checks (another country, an old day or a made-up one = the normal price). A pause: Pro closes now, the paid days stay, at most 120 days a year, opens on the day or
earlier. All the money back: written down once per person, Pro closes, Kyenzo reads why. A month for a month: once per friend, never yourself, twelve a year, for a
giver with or without a subscription. The ten percent is gone. "Delete my account" knows the tables. Who may call what.
Run: python3 tests/lc191_sql.test.py (needs a local PostgreSQL 16)."""
import os, json, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc155_sql.test.py'), encoding='utf-8').read()
g = {'__file__': os.path.join(ROOT, 'tests', 'lc155_sql.test.py'), '__name__': 'lc191'}
exec(compile(src[:src.index("ok(off('new@x.be')['why'] == 'off'")].replace("DB = 'lc155'", "DB = 'lc191'").replace("'__name__': 'lc155'", "'__name__': 'lc191'"), 'lc155-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, U1, U2, jl, off = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1', 'U2', 'jl', 'off'])
has = lambda t: PG("select count(*) from pg_tables where schemaname = 'public' and tablename = '%s'" % t) == 1
fn = lambda f: PG("select count(*) from pg_proc where proname = '%s'" % f) > 0
# what this file reads and the chain does not have: the smallest version of it
apply('list', "create table if not exists public.lc164_list (tbl text not null, col text not null, k text not null, acct text not null default '', primary key (tbl, col, k));")
if not has('lc75_refcodes'): apply('codes', "create table public.lc75_refcodes (user_id uuid primary key, email text not null default '', code text not null unique, created_at timestamptz not null default now());")
if not has('lc73_attrib'): apply('attrib', "create table public.lc73_attrib (user_id uuid, email text, code text, ref text, device text, first_at timestamptz default now(), created_at timestamptz default now());")
apply('stubs', """
create or replace function public._lc73_ref_email(p_code text) returns text language sql stable security definer as $$ select lower(email) from public.lc75_refcodes where code = lower(p_code) $$;
create or replace function public._lc139_admin_email(p_email text) returns boolean language sql stable as $$ select lower(p_email) = 'owner@test.be' $$;
create or replace function public._lc_create_license(p_email text, p_source text, p_kind text, p_tier int, p_life boolean, p_exp timestamptz, p_tok int, p_flags jsonb, p_dev int) returns table (license_key text) language plpgsql as $$ declare k text := 'LC-NEW-' || substr(md5(p_email || clock_timestamp()::text), 1, 6); begin insert into public.licenses (license_key, email, source, kind, tier, expires_at) values (k, lower(p_email), p_source, p_kind, p_tier, p_exp); return query select k; end $$;
alter table arena.lc34_pro_sales add column if not exists paid_at bigint, add column if not exists license_expires bigint;
alter table public.licenses add column if not exists revoked boolean default false;""")
apply('lc191', S('20270103100000_lc191_offer.sql')); apply('lc191 again', S('20270103100000_lc191_offer.sql'))
q("select public.lc155_save('{\"on\": true}')", OWN); PG("update public.lc155_cfg set v = v || jsonb_build_object('ny_ends', now() + interval '3 days') where k = 'offer'")
mail = lambda u: PG("select lower(email) from auth.users where id = '%s'" % u)
def req(c, sql):   # a request from the browser with Cloudflare's country on it
    return PG("select set_config('request.headers', '{\"cf-ipcountry\": \"%s\"}', false)" % c + '; ' + sql) if False else jl(PG("with h as (select set_config('request.headers', '{\"cf-ipcountry\": \"%s\"}', true) as x) select (case when x <> '' then %s end)::text from h" % (c, sql)))

# ================= 1. a fair price =================
P = lambda c, f: PG('select public._lc191_price(%d, %s)' % (c, f))
ok([P(999, 0.35), P(3900, 0.35), P(19950, 0.35), P(999, 0.6), P(3900, 0.6), P(1999, 0.35), P(3900, 1), P(200, 0.35)] == [349, 1349, 6999, 599, 2349, 699, 3900, 149], 'prices end on .49 or .99, the normal price stays as it is, never under 1.49: %s' % [P(999, 0.35), P(3900, 0.35), P(19950, 0.35), P(999, 0.6), P(3900, 0.6), P(1999, 0.35), P(3900, 1), P(200, 0.35)])
js = open(os.path.join(ROOT, 'functions', 'stripe', 'stripe.js'), encoding='utf-8').read()
EU = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split()
ok(all(float(PG("select public._lc191_fair('%s')" % c)) == 1 for c in EU + ['US', 'GB', 'NO', 'CH', 'CA', 'AU', '', 'XX']), 'one price in the whole EU, and the normal price for the rich countries and for an unknown one')
ok([float(PG("select public._lc191_fair('%s')" % c)) for c in ('IN', 'NG', 'KE', 'PK', 'BR', 'ZA', 'TR')] == [.35, .35, .35, .35, .6, .6, .6], 'about a third in India, Nigeria, Kenya and Pakistan, sixty percent in Brazil, South Africa and Turkey')
o = off('new@x.be'); ok(o['first_cents'] == 999 and o['std_cents'] == 3900 and 'fair' not in o, 'without a country: the normal price')
o = req('IN', "public._lc155_offer('new@x.be')"); ok((o['first_cents'], o['std_cents'], o['month_cents']) == (349, 1349, 699) and o['fair']['c'] == 'IN' and o['fair']['first_full'] == 999 and o['fair']['std_full'] == 3900 and len(o['fair']['sig']) == 24, 'India: 3.49 first, then 13.49 a month: %s' % o)
o2 = req('DE', "public._lc155_offer('new@x.be')"); ok(o2['first_cents'] == 999 and 'fair' not in o2, 'Germany: the normal price')
sig = o['fair']['sig']; A = lambda c, s: jl(PG("select public._lc191_offer('new@x.be', '%s', '%s')::text" % (c, s)))
ok(A('IN', sig)['first_cents'] == 349, 'the payment gets the same price with the signature'); ok(A('NG', sig)['first_cents'] == 999 and A('IN', 'a' * 24)['first_cents'] == 999 and A('IN', '')['first_cents'] == 999 and A('', '')['first_cents'] == 999, 'another country, a made-up signature or none: the normal price')
old = PG("select public._lc191_sig('IN', (now() at time zone 'utc')::date - 1)"); older = PG("select public._lc191_sig('IN', (now() at time zone 'utc')::date - 3)")
ok(float(PG("select public._lc191_check('IN', '%s')" % old)) == .35 and float(PG("select public._lc191_check('IN', '%s')" % older)) == 1, 'a page that stood open since yesterday still works, one of three days ago asks for the price again')
ok(off('new@x.be')['first_cents'] == 999, 'the country never leaks into the next question')
ok(req('IN', 'public.lc155_state()')['offer']['first_cents'] == 349, 'the page sees it in its state')

# ================= 2. a pause =================
M = mail(U2); PG("delete from public.licenses where lower(email) = '%s'" % M)
PG("insert into arena.lc34_pro_sales (session_id, email, plan, amount_cents, status, created, expires, tier, subscription_id, license_key, paid_at) values ('cs_p1', '%s', 'monthly', 3900, 'paid', 1, 2, 2, 'sub_p1', 'LC-P1', 5)" % M)
PG("insert into public.licenses (license_key, email, source, kind, tier, expires_at) values ('LC-P1', '%s', 'stripe', 'Pro monthly', 2, now() + interval '19 days')" % M)
pro = lambda e: PG("select count(*) from public.licenses where lower(email) = '%s' and tier >= 2 and not coalesce(revoked, false) and expires_at > now()" % e) > 0
pause = lambda days, left=18: jl(PG("select public._lc191_pause('%s', 'sub_p1', now() + interval '%s days', %d)::text" % (M, days, left * 86400)))
ok(pause(0.2)['reason'] == 'bad_date' and pause(200)['reason'] == 'bad_date' and pro(M), 'a pause of an hour or of half a year is refused')
r = pause(28); ok(r['ok'] and r['license'] == 'LC-P1' and not pro(M), 'paused: Pro closes at once')
st = q('select public.lc155_state()', U2)['paused']; ok(st['left_days'] == 18, 'the page knows the pause and the days that are kept: %s' % st)
ok(pause(28)['reason'] == 'paused_enough', 'one pause at a time'); ok('paused until' in PG("select body from public.lc72_msgs where user_id = '%s' order by id desc limit 1" % U2), 'it says so in the chat')
ok(PG('select public.lc191_tick()') == 0 and not pro(M), 'before the day nothing opens')
PG("update public.lc191_pauses set until_at = now() - interval '1 minute' where email = '%s'" % M)
ok(PG('select public.lc191_tick()') == 1 and pro(M) and PG('select public.lc191_tick()') == 0, 'on the day Pro opens by itself, once')
ok(17.9 < float(PG("select extract(epoch from expires_at - now()) / 86400 from public.licenses where license_key = 'LC-P1'")) < 19.2, 'with the eighteen days they had, and a day of air')
ok('Welcome back' in PG("select body from public.lc72_msgs where user_id = '%s' order by id desc limit 1" % U2) and q('select public.lc155_state()', U2)['paused'] is None, 'welcome back, and no pause in the state')
PG("update public.lc191_pauses set started_at = now() - interval '28 days'"); left = PG("select public._lc191_can_pause('%s')" % M); ok(left == 92, 'of the 120 days a year, 92 are left: %s' % left)
r = pause(28, 10); i = jl(PG("select public._lc191_resume('%s', 'sub_p1')::text" % M)); ok(i['ok'] and i['left'] == 864000 and i['id'] == r['id'], 'going on earlier: the server knows the days that are left')
ok(PG("select public._lc191_go_on(%d, 'self')" % r['id']) in (True, 't') and pro(M) and PG("select public._lc191_go_on(%d, 'self')" % r['id']) in (False, 'f'), 'and Pro is open again, once'); ok(jl(PG("select public._lc191_resume('%s', 'sub_p1')::text" % M))['reason'] == 'not_paused', 'nothing to continue any more')

# ================= 3. all the money back =================
n0 = PG("select owner_unread from public.lc72_threads where user_id = '%s'" % U2)
PG("select public._lc191_refunded('%s', 'sub_p1', 3900, 'Too <b>hard</b> for me')" % M)
ok(not pro(M) and PG("select cents || '|' || reason from public.lc191_refunds where email = '%s'" % M) == '3900|Too bhard/b for me', 'written down, and Pro is closed')
L = PG("select json_agg(json_build_array(from_owner, body) order by id) from (select * from public.lc72_msgs where user_id = '%s' order by id desc limit 2) x" % U2)
ok(L[0][0] is False and 'Too bhard/b for me' in L[0][1] and L[1][0] is True and 'on its way back' in L[1][1] and PG("select owner_unread from public.lc72_threads where user_id = '%s'" % U2) > n0, 'Kyenzo reads why, on top of his chats')
PG("select public._lc191_refunded('%s', 'sub_p1', 3900, 'again')" % M); ok(PG("select count(*) from public.lc191_refunds") == 1, 'one row per person')

# ================= 4. give a month, get a month =================
G = mail(U1); c = q('select public.lc75_my_refcode()', U1)['code']; ok(re.match(r'^k[a-z0-9]{6,10}$', c) and q('select public.lc75_my_refcode()', U1)['code'] == c, 'everybody has one link of his own')
give = lambda e, sub='sub_f': jl(PG("select public._lc191_give('%s', '%s')::text" % (e, sub)))
ok(give('nobody@x.be')['ok'] is False, 'nobody brought this buyer: nothing')
PG("insert into public.lc73_attrib (user_id, email, ref, first_at) values (gen_random_uuid(), 'friend@x.be', '%s', now()), (gen_random_uuid(), '%s', '%s', now())" % (c, G, c))
r = give('Friend@x.be '); ok(r['ok'] and r['giver'] == G and r['days'] == 30 and r['giver_sub'] == '', 'a friend paid: both get a month: %s' % r); ok(give('friend@x.be')['ok'] is False, 'once per friend'); ok(give(G)['ok'] is False, 'never for yourself')
PG("delete from public.licenses where lower(email) = '%s'" % G); PG("select public._lc191_free_month('%s', 30)" % G); d = lambda: float(PG("select extract(epoch from max(expires_at) - now()) / 86400 from public.licenses where lower(email) = '%s' and tier >= 2" % G))
ok(29.9 < d() < 30.1, 'a giver without Pro gets thirty days'); PG("select public._lc191_free_month('%s', 30)" % G); ok(59.9 < d() < 60.1 and PG("select count(*) from public.licenses where lower(email) = '%s'" % G) == 1, 'a giver with Pro gets thirty days on top')
PG("select public._lc191_gave('friend@x.be', 30, 30)"); ok(q('select public.lc75_my_refcode()', U1)['months'] == 1 and 'You both get a month' in PG("select body from public.lc72_msgs where user_id = '%s' order by id desc limit 1" % U1), 'his page counts it, and he hears it in the chat')
for k in range(14): PG("insert into public.lc73_attrib (user_id, email, ref, first_at) values (gen_random_uuid(), 'f%d@x.be', '%s', now())" % (k, c))
n = sum(give('f%d@x.be' % k)['ok'] is True for k in range(14)); ok(n == 11, 'twelve a year for one person: %d more' % n)
ok(PG("select coalesce(public.lc73_discount_for('friend@x.be'), 'none')") == 'none', 'the ten percent is gone')

# ================= Stripe as the seller: a switch =================
ok(q('select public.lc191_managed()', OWN) == {'ok': True, 'on': False} and q('select public.lc191_managed(true)', OWN)['on'] is True and PG("select v->>'managed' from public.lc155_cfg where k = 'offer'") in (True, 'true'), 'the switch is off at first, the owner can put it on')
ok('_error' in q('select public.lc191_managed(true)', U1) and '_error' in q('select public.lc191_managed(true)', None, 'anon'), 'nobody else can'); q("select public.lc155_save('{\"on\": true}')", OWN); ok(q('select public.lc191_managed()', OWN)['on'] is True, 'saving the other switches keeps it')

# ================= 5. who may call what =================
ok(all('_error' in q(x, U1) for x in ["select public._lc191_fair_now()", "select public._lc191_sig('IN', current_date)", "select public._lc191_offer('a@b.be', 'IN', '')", "select public._lc191_pause('a@b.be', 's', now() + interval '9 days', 5)", "select public._lc191_go_on(1, 'x')", "select public._lc191_give('a@b.be', '')", "select public._lc191_free_month('a@b.be', 30)", "select public._lc191_refunded('a@b.be', '', 1, '')", 'select public.lc191_tick()', 'select * from public.lc191_key', 'select * from public.lc191_pauses', 'select * from public.lc191_refunds']), 'none of it can be called or read from the app')
ok(q('select public.lc155_state()', None, 'anon')['ok'] and '_error' in q('select public.lc75_my_refcode()', None, 'anon'), 'a guest sees the offer, and has no link of his own')
ok(PG("select count(*) from public.lc164_list where tbl like 'lc191%'") == 3, '"Delete my account" knows the pauses and the friends')
T = g['g']['G']; print('\n%d passed, %d failed' % (T['P'], T['F']))
raise SystemExit(1 if T['F'] else 0)
