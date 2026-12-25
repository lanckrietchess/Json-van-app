#!/usr/bin/env python3
"""PostgreSQL test for LC186 (9.132.0): a first month that was paid with only an e-mail address moves to the account that signs in on that phone (the id of the
paid Stripe session is the key), once, and never away from somebody who has an account; the "once per account" mark and the free days go along, the typed
address loses its way to the subscription. The numbers of the road: the owner sees everybody, a partner only his own code. On the SQL chain of
tests/lc155_sql.test.py. Run: python3 tests/lc186_sql.test.py (PostgreSQL 16)."""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc155_sql.test.py')).read()
g = {'__file__': os.path.join(ROOT, 'tests', 'lc155_sql.test.py'), '__name__': 'lc186'}
exec(compile(src[:src.index("jl = lambda x:")].replace("\"DB = 'lc155'\"", "\"DB = 'lc186'\""), 'lc155-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, U1, U2 = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1', 'U2'])
PG('alter table arena.lc34_pro_sales add column if not exists paid_at bigint, add column if not exists customer_id text, add column if not exists license_expires bigint; alter table public.lc73_trials add column if not exists trial_end timestamptz, add column if not exists converted_at timestamptz; alter table public.licenses add column if not exists flags jsonb')
PG("create or replace function public._lc_throttle(p_k text, p_n integer) returns boolean language sql as 'select false'")   # lives in LC30's part of the live database
s109 = S('20261127100000_lc109_short_link_fill.sql'); i = s109.index('create or replace function public._lc109_mine'); PG(s109[i:s109.index('$$;', i) + 3])
F = '20261231100000_lc186_guest_sale.sql'
apply('lc186', S(F)); apply('lc186 again', S(F))
q("select public.lc155_save('{\"on\": true}')", OWN); PG("update public.lc155_cfg set v = v || jsonb_build_object('ny_ends', now() + interval '3 days') where k = 'offer'")
ME = PG("select lower(email) from auth.users where id = '%s'" % U2); one = lambda s: PG(s)
def sale(sid, mail, key, days=0, status='paid', ago=0):
    PG("insert into arena.lc34_pro_sales (session_id, email, plan, amount_cents, status, created, expires, tier, subscription_id, license_key, paid_at) values ('%s', '%s', 'monthly', 999, '%s', 1, 2, 2, 'sub_%s', %s, (extract(epoch from now() - interval '%s days') * 1000)::bigint)" % (sid, mail, status, sid[3:], "'%s'" % key if key else 'null', ago))
    if key: PG("insert into public.licenses (license_key, email, source, kind, tier, expires_at) values ('%s', '%s', 'stripe', 'Pro monthly', 2, now() + interval '37 days')" % (key, mail))
    PG("insert into public.lc155_claims (email, status, kind, trial_days, session_id, expires_at, paid_at) values ('%s', 'paid', 'newyear', %s, '%s', now(), now())" % (mail, days, sid))
    if days: PG("insert into public.lc73_trials (session_id, email, subscription_id, trial_end) values ('%s', '%s', 'sub_%s', now() + interval '%s days')" % (sid, mail, sid[3:], days))
C = lambda sid, who=U2: q("select public.lc186_claim_sale('%s')" % sid, who)
PG("delete from public.licenses where lower(email) = '%s'" % ME); PG("delete from public.lc155_claims where email = '%s'" % ME)
sale('cs_guest00001', 'anna@gmial.com', 'LC-GUEST1', 7)
ok('_error' in q("select public.lc186_claim_sale('cs_guest00001')", None, 'anon'), 'a guest cannot call it')
ok(C("x'; select 1").get('_error') or C('nope').get('error') == 'bad_session', 'only the id of a Stripe session')
ok(C('cs_unknown0001').get('error') == 'not_found', 'an unknown session moves nothing')
r = C('cs_guest00001'); ok(r == {'ok': True, 'moved': True}, 'signed in with another address on the phone that paid: the purchase moves to the account: %s' % r)
ok(one("select lower(email) || '/' || (flags ->> 'moved_from') from public.licenses where license_key = 'LC-GUEST1'") == ME + '/anna@gmial.com' and one("select email from arena.lc34_pro_sales where session_id = 'cs_guest00001'") == ME
   and one("select email from public.lc73_trials where session_id = 'cs_guest00001'") == ME, 'licence, sale and free days are on the account')
a = q("select public.lc155_state()", U2); ok(a['after'] and a['after']['in_trial'] and a['offer']['why'] in ('used', 'already_member'), 'the offer is used on the account, and the end of the month finds it')
ok(one("select status || coalesce(session_id, '-') from public.lc155_claims where email = 'anna@gmial.com'") == 'paid-', 'the typed address keeps its "used", without a way to the subscription')
ok(C('cs_guest00001') == {'ok': True, 'moved': False}, 'a second time changes nothing')
O = PG("select lower(email) from auth.users where id = '%s'" % U1); sale('cs_member0001', O, 'LC-MEMBER1')
ok(C('cs_member0001').get('error') == 'has_account' and one("select lower(email) from public.licenses where license_key = 'LC-MEMBER1'") == O, 'an address with an account of its own keeps its purchase')
sale('cs_early00001', 'b@c.be', '', 0); ok(C('cs_early00001').get('error') == 'pending', 'paid, the key is still being made: try again')
sale('cs_open000001', 'd@c.be', 'LC-OPEN1', 0, 'open'); ok(C('cs_open000001').get('error') == 'not_found', 'not paid: nothing')
sale('cs_old0000001', 'e@c.be', 'LC-OLD1', 0, 'paid', 70); ok(C('cs_old0000001').get('error') == 'too_old', 'after 60 days it is closed')
# the numbers of the road
PG("create table if not exists public.lc94_excluded (aid text primary key)"); PG("alter table public.lc94_funnel drop constraint if exists lc94_funnel_step")
cols = PG("select string_agg(column_name, ',') from information_schema.columns where table_schema = 'public' and table_name = 'lc94_funnel'")
for aid, src_, steps in [('dev-a000001', 'dm1', ['dm_open', 'dm_claim', 'review_seen', 'plan_seen', 'paywall_seen', 'checkout_started', 'paid']), ('dev-b000001', 'dm1', ['dm_open']), ('dev-c000001', 'timo', ['dm_open', 'link_name', 'first_review_done']), ('dev-d000001', 'dm1', ['first_open']), ('dev-e000001', 'dm1', ['dm_open', 'dm_claim'])]:
    for s in steps: PG("insert into public.lc94_funnel (aid, step, src) values ('%s', '%s', '%s') on conflict do nothing" % (aid, s, src_))
PG("insert into public.lc94_excluded (aid) values ('dev-e000001') on conflict do nothing")
r = q("select public.lc186_road('', 14)", OWN); ok(r.get('ok') and r['all'] and (r['opened'], r['named'], r['seen'], r['plan'], r['offer'], r['pay'], r['paid']) == (3, 2, 2, 1, 1, 1, 1), 'the owner sees the whole road, without the test devices: %s' % r)
ok(q("select public.lc186_road('timo', 14)", U1).get('error') == 'forbidden' and q("select public.lc186_road('', 14)", U1).get('error') == 'forbidden' and '_error' in q("select public.lc186_road('', 14)", None, 'anon'), 'nobody else sees numbers')
PG("insert into public.lc151_partners (slug, name, email) values ('timo', 'Timo', '%s') on conflict do nothing" % O); PG("insert into public.lc73_links (code, label, dest, platform, partner_email, active) values ('timo', 'Timo', '/app.html', 'instagram', '%s', true) on conflict do nothing" % O)
r = q("select public.lc186_road('timo', 14)", U1); ok(r.get('ok') and not r['all'] and (r['opened'], r['named'], r['seen'], r['plan']) == (1, 1, 1, 0), 'a partner sees only the people of his own link: %s' % r)
G = g['g']['G'] if 'g' in g and 'G' in g['g'] else g['G']; print('\n%d passed, %d failed' % (G['P'], G['F'])); raise SystemExit(1 if G['F'] else 0)
