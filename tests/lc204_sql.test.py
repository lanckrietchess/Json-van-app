#!/usr/bin/env python3
"""PostgreSQL test for sql/20270108100000_lc204_lifetime.sql (LC204, 9.140.0), on the chain of tests/lc191_sql.test.py (and so lc155).
The ladder (100 at 200, 50 at 300, 50 at 400, then closed), how many are gone only from ten on, what was paid for Pro comes off (never below 50, nothing after a refund),
who has it already, the number of a place (also a freed one), the video for the first ten, the hello, the money back, the owner's switch, the month page, who may call what.
Run: python3 tests/lc204_sql.test.py (needs a local PostgreSQL 16)."""
import os, json, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc191_sql.test.py'), encoding='utf-8').read()
g = {'__file__': os.path.join(ROOT, 'tests', 'lc191_sql.test.py'), '__name__': 'lc204'}
exec(compile(src[:src.index('# ================= 1. a fair price')].replace("DB = 'lc191'", "DB = 'lc204'").replace("'__name__': 'lc191'", "'__name__': 'lc204'"), 'lc191-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, U1, U2, jl, has, fn = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1', 'U2', 'jl', 'has', 'fn'])
mail = lambda u: PG("select lower(email) from auth.users where id = '%s'" % u)
apply('pays', re.search(r"create or replace function public\._lc151_payments\(\).*?\nend \$\$;", S('20261219100000_lc151_partners_split.sql'), re.S).group(0))
if not fn('_lc_require_admin'): apply('adm', "create or replace function public._lc_require_admin() returns void language plpgsql security definer as $$ begin if not public._lc151_admin() then raise exception 'forbidden' using errcode = '42501'; end if; end $$;")
if not has('lc203_starts'): apply('starts', "create table public.lc203_starts (id uuid default gen_random_uuid(), name text, token text, lead_id uuid, device text, opened_at timestamptz default now());")
if not has('lc187_notes'): apply('notes', "create table public.lc187_notes (k text, ref text, token text default '', lead_id uuid, n int default 0, body text default '', at timestamptz default now(), primary key (k, ref));")
apply('note fn', """create or replace function public._lc187_awake() returns boolean language sql as $$ select true $$;
create or replace function public._lc187_note(a text, b text, c text, d uuid, e int, f text) returns boolean language plpgsql as $$ begin insert into public.lc187_notes (k, ref, token, n, body) values (a, b, c, e, f) on conflict do nothing; return found; end $$;
create table if not exists public.lc65_members (user_id uuid primary key, name text);""")
apply('cols', "alter table public.licenses add column if not exists status text default 'active', add column if not exists created_at timestamptz default now(); alter table public.lc72_threads add column if not exists priority boolean default false, add column if not exists priority_at timestamptz; alter table public.lc73_trials add column if not exists started_at timestamptz default now(), add column if not exists cancelled boolean default false;")
apply('lc204', S('20270108100000_lc204_lifetime.sql')); apply('lc204 again', S('20270108100000_lc204_lifetime.sql'))
of = lambda e='': jl(PG("select public._lc204_offer('%s')::text" % e))
o = of(); ok(o['why'] == 'sign_in' and (o['step'], o['full_cents'], o['cents'], o['cap'], o['next_cents']) == (1, 20000, 20000, 100, 30000) and o['taken'] is None and o['left'] is None and o['bonus'] is True, 'it starts at EUR 200 for the first hundred, and says nothing about an empty list')
ok(of('new@x.be')['why'] == 'ok', 'a new address may buy')
n = [0]
def pay(e, cents=20000, pi=None, plan_sub=''):
    n[0] += 1; i = n[0]; sid = 'cs_life_%d' % i
    PG("insert into arena.lc34_pro_sales (session_id, email, plan, tranche, amount_cents, status, created, expires, tier, license_key, paid_at) values ('%s', '%s', 'lifetime', 1, %d, 'paid', 1, 2, 2, 'LC-L%d', (extract(epoch from now()) * 1000)::bigint)" % (sid, e, cents, i))
    PG("insert into public.licenses (license_key, email, source, kind, tier, expires_at) values ('LC-L%d', '%s', 'stripe', 'Pro lifetime', 2, '2126-01-01')" % (i, e))
    return sid, jl(PG("select public._lc204_paid('%s', '%s', '%s', %d)::text" % (sid, pi or 'pi_%d' % i, e, cents)))
sid, r = pay('one@x.be'); ok(r == {'ok': True, 'seat': 1, 'bonus': True}, 'the first buyer is number 1, with a video')
ok(jl(PG("select public._lc204_paid('%s', 'pi_1', 'one@x.be', 20000)::text" % sid))['seat'] == 1 and PG('select count(*) from public.lc204_seats') == 1, 'a webhook that comes twice changes nothing')
ok(of('one@x.be')['why'] == 'already', 'who has it cannot buy it again'); ok(of('ONE@x.be ')['why'] == 'already', 'capitals and spaces do not matter')
for i in range(2, 12): pay('b%d@x.be' % i)
ok([PG("select bonus from public.lc204_seats where seat = %d" % k) for k in (10, 11)] in ([True, False], ['t', 'f']), 'the video is for the first ten'); o = of(); ok(o['taken'] == 11 and o['left'] == 89 and o['bonus'] is False, 'from ten on the page says how many are left')
PG("insert into public.lc204_seats (session_id, seat, email, cents, pi) select 'cs_x' || g, g, 'x' || g || '@y.be', 20000, 'pi_x' || g from generate_series(12, 100) g")
o = of(); ok((o['step'], o['full_cents'], o['cap'], o['left'], o['next_cents']) == (2, 30000, 150, 50, 40000), 'after a hundred: EUR 300 for fifty')
PG("insert into public.lc204_seats (session_id, seat, email, cents, pi) select 'cs_x' || g, g, 'x' || g || '@y.be', 30000, 'pi_x' || g from generate_series(101, 150) g")
o = of(); ok((o['step'], o['full_cents'], o['cap'], o['next_cents']) == (3, 40000, 200, None), 'then EUR 400 for the last fifty')
PG("insert into public.lc204_seats (session_id, seat, email, cents, pi) select 'cs_x' || g, g, 'x' || g || '@y.be', 40000, 'pi_x' || g from generate_series(151, 200) g")
ok(of('z@x.be')['why'] == 'sold_out', 'after two hundred it is closed'); PG("delete from public.lc204_seats where seat > 11")
# ---- what was paid counts
PG("insert into arena.lc34_pro_sales (session_id, email, plan, amount_cents, status, created, expires, tier, subscription_id, paid_at) values ('cs_m1', 'month@x.be', 'monthly', 999, 'paid', 1, 2, 2, 'sub_m1', (extract(epoch from now()) * 1000)::bigint)")
o = of('month@x.be'); ok(o['why'] == 'ok' and (o['credit_cents'], o['cents'], o['full_cents']) == (999, 19001, 20000), 'the first month of 9.99 comes off: 190.01')
PG("insert into public.lc73_sub_events (kind, email, amount_cents, ref) values ('renewal', 'month@x.be', 3900, 'in_1'), ('renewal', 'month@x.be', 3900, 'in_2')")
ok(of('month@x.be')['credit_cents'] == 8799, 'so do the months after it')
PG("insert into public.lc73_sub_events (kind, email, amount_cents, ref) select 'renewal', 'month@x.be', 3900, 'in_' || g from generate_series(3, 9) g"); o = of('month@x.be'); ok((o['credit_cents'], o['cents']) == (15000, 5000), 'never below EUR 50')
PG("insert into public.lc191_refunds (email, sub_id, cents, reason) values ('month@x.be', 'sub_m1', 999, '')"); ok(of('month@x.be')['credit_cents'] == 0, 'who got the money back has nothing to take off')
PG("insert into public.lc36_token_credits (email, tokens, pack, amount_cents, session_id) values ('tok@x.be', 100, 't100', 1000, 'cs_t')") if has('lc36_token_credits') else None
ok(of('tok@x.be')['credit_cents'] == 0, 'tokens do not count'); ok(of('one@x.be')['credit_cents'] == 0, 'the lifetime payment itself is not a credit')
# ---- hello
M = mail(U2); PG("delete from public.licenses where lower(email) = '%s'" % M); s2, r2 = pay(M); PG("update public.lc204_seats set bonus = true where session_id = '%s'" % s2)
k = PG('select public.lc204_hello()'); body = PG("select body from public.lc72_msgs where user_id = '%s' order by id desc limit 1" % U2)
ok(k == 1 and 'You are number %d with lifetime access' % r2['seat'] in body and 'video about one of your own games' in body, 'the hello says the number and asks for the game: %s' % body); ok(PG('select public.lc204_hello()') == 0, 'once')
st = q('select public.lc204_state()', U2); ok(st['mine']['n'] == r2['seat'] and st['mine']['refund_until'] and st['offer']['why'] == 'already', 'the member sees the number and until when the money can go back')
st = q('select public.lc204_state()', None, 'anon') if 'anon' in q.__code__.co_varnames else jl(PG('select public.lc204_state()::text')); ok(st['mine'] is None and st['offer']['full_cents'] == 20000, 'a visitor sees the price')
# ---- the month page
sp = jl(PG("select public._lc174_span('%s')::text" % M)); ok(sp['kind'] == 'month' and sp['first'] and sp['life'] and not sp['renews'] and sp['end'], 'the first month is a real first month: %s' % sp)
PG("update public.licenses set created_at = now() - interval '60 days' where lower(email) = '%s'" % M); sp = jl(PG("select public._lc174_span('%s')::text" % M)); ok(sp['kind'] == 'year' and sp['end'] is None and not sp['first'], 'after it there is no end date')
# ---- the phone
PG('select public._lc203_sales_note()'); ok(PG("select count(*) from public.lc187_notes where body like '%bought lifetime access%€200.00%'") >= 1 and PG("select count(*) from public.lc187_notes where body like '%a year of Pro%'") == 0, 'his phone says lifetime access')
# ---- the money back
ok(jl(PG("select public._lc204_refund('pi_nope', false, '')::text"))['ok'] is False, 'a payment that is something else is left alone')
r = jl(PG("select public._lc204_refund('pi_%d', true, 'no time <b>')::text" % n[0])); ok(r['ok'] and r['cents'] == 20000, 'the money goes back')
ok(PG("select count(*) from public.licenses where lower(email) = '%s' and not coalesce(revoked, false)" % M) == 0 and PG("select status from arena.lc34_pro_sales where session_id = '%s'" % s2) == 'refunded', 'Pro closes and the books say so')
ok('no time b' in PG("select string_agg(body, ' ') from public.lc72_msgs where user_id = '%s' and not from_owner" % U2), 'Kyenzo reads why'); ok(jl(PG("select public._lc204_refund('pi_%d', true, '')::text" % n[0])).get('again'), 'twice does nothing')
ok(q('select public.lc204_state()', U2)['offer']['why'] == 'ok', 'he may come back'); x, r = pay('later@x.be'); ok(r['seat'] == r2['seat'], 'the next buyer gets the free number')
# ---- the owner
a = q('select public.lc204_admin()', OWN); ok(a['ok'] and a['sold'] == 12 and a['back'] == 1 and len(a['list']) == 12 and a['cents'] == 240000, 'the owner sees who, how many and how much')
ok(q("select public.lc204_video('%s', true)" % sid, OWN)['ok'] and [z for z in q('select public.lc204_admin()', OWN)['list'] if z['n'] == 1][0]['video'], 'he ticks the video')
ok(q("select public.lc204_save('{\"on\": false}')", OWN)['cfg']['on'] is False and of('new@x.be')['why'] == 'off', 'one switch closes it')
ok(q("select public.lc204_save('{\"on\": true, \"steps\": [{\"n\": 5, \"c\": 100}]}')", OWN).get('error') == 'bad_steps', 'a price of one euro is refused')
ok(q("select public.lc204_save('{\"on\": true, \"steps\": [{\"n\": 20, \"c\": 15000}, {\"n\": 20, \"c\": 25000}]}')", OWN)['ok'] and of('new@x.be')['cents'] == 15000 and of('new@x.be')['next_cents'] == 25000, 'he can change the ladder')
ok(PG('select public._lc155_trial_days()') == 14, 'fourteen free days')
for f, who in [('public.lc204_state()', 'anon'), ]: ok(PG("select has_function_privilege('%s', '%s', 'execute')" % (who, f)) in (True, 't'), f + ' is open')
for f in ['public._lc204_offer(text)', 'public._lc204_paid(text, text, text, int, boolean)', 'public._lc204_refund(text, boolean, text)', 'public._lc204_credit(text)', 'public.lc204_admin()', 'public.lc204_save(jsonb)', 'public.lc204_hello()']: ok(PG("select has_function_privilege('anon', '%s', 'execute')" % f) in (False, 'f'), f + ' is closed for a visitor')
for f in ['public._lc204_paid(text, text, text, int, boolean)', 'public._lc204_refund(text, boolean, text)', 'public._lc204_offer(text)']: ok(PG("select has_function_privilege('authenticated', '%s', 'execute')" % f) in (False, 'f'), f + ' is closed for a member')
ok('_error' in q('select public.lc204_admin()', U1) and '_error' in q("select public.lc204_save('{\"on\": true}')", U1), 'a member is no owner')
T = g['g']['g']['G']; print('\n%d passed, %d failed' % (T['P'], T['F']))
raise SystemExit(1 if T['F'] else 0)
