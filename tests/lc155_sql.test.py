#!/usr/bin/env python3
"""PostgreSQL test for LC155 (9.122.0), on the SQL chain of tests/lc151_sql.test.py: the entry offer (off by default, New Year price
until the end date, once per account, no members, the free days only for an account without a trial), one open checkout, the giveaway
(own device or account only, limits), the owner's hub, and who may call what. Run: python3 tests/lc155_sql.test.py (PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc151_sql.test.py')).read()
i = src.index("apply('lc151'"); i = src.index('\n', i) + 1
g = {'__file__': os.path.join(ROOT, 'tests', 'lc151_sql.test.py'), '__name__': 'lc155'}
exec(compile(src[:i].replace("DB = 'lc151'", "DB = 'lc155'"), 'lc151-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, U1, U2 = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1', 'U2'])
F = '20261223100000_lc155_new_year_offer_giveaway_links.sql'
apply('lc155', S(F)); apply('lc155 again', S(F))
jl = lambda x: x if isinstance(x, dict) else json.loads(x)
off = lambda e: jl(PG("select public._lc155_offer('%s')::text" % e))
ok(off('new@x.be')['why'] == 'off', 'the offer starts switched off')
ok('_error' in q("select public.lc155_save('{\"on\": true}')", U1), 'a member cannot switch it on')
ok('_error' in q("select public.lc155_admin()", None, 'anon'), 'a guest cannot open the hub')
ok(q("select public.lc155_save('{\"on\": true, \"gw_on\": true}')", OWN).get('ok'), 'the owner switches both on')
PG("update public.lc155_cfg set v = v || jsonb_build_object('ny_ends', now() + interval '3 days', 'gw_ends', now() + interval '9 days') where k = 'offer'")
o = off('new@x.be'); ok((o['why'], o['first_cents'], o['std_cents'], o['trial_ok'], o['trial_days']) == ('ok', 999, 1999, True, 7), 'new account: 9.99 first, 19.99 after, 7 free days: %s' % o)
PG("insert into public.lc73_trials (session_id, email) values ('cs_old', 'Had@x.be')"); ok(off('had@x.be')['trial_ok'] is False, 'trial used before: no free days')
PG("update public.lc155_cfg set v = v || jsonb_build_object('ny_ends', now() - interval '1 minute') where k = 'offer'")
o = off('new@x.be'); ok(o['first_cents'] == 1999 and not o['newyear'], 'after the end date: 19.99 from the first month')
PG("update public.lc155_cfg set v = v || jsonb_build_object('ny_ends', now() + interval '3 days') where k = 'offer'")
op = lambda e: jl(PG("select public._lc155_open('%s', 'newyear', 7, 2100)::text" % e))
ok(op('new@x.be')['ok'], 'a checkout is reserved'); ok(op('new@x.be').get('reason') == 'in_progress', 'a second one at the same moment is refused')
PG("select public._lc155_session('new@x.be', 'cs_1', 'https://checkout.stripe.com/c/pay/1')"); ok(op('new@x.be').get('url', '').endswith('/1'), 'the open checkout is given back')
PG("select public._lc155_expired('cs_1')"); ok(op('new@x.be')['ok'], 'expired: a new checkout is possible')
PG("select public._lc155_release('new@x.be')"); ok(PG("select count(*) from public.lc155_claims") in ('0', 0), 'a failed checkout leaves nothing behind')
op('new@x.be'); PG("select public._lc155_session('new@x.be', 'cs_2', 'https://checkout.stripe.com/c/pay/2')"); PG("select public._lc155_paid('other@x.be', 'cs_2')")
ok(off('new@x.be')['why'] == 'used' and off('other@x.be')['why'] == 'ok', 'paid: used on the ACCOUNT that opened it, also with another e-mail on Stripe')
ok(op('new@x.be').get('reason') == 'used', 'never a second claim'); PG("select public._lc155_expired('cs_2')"); ok(off('new@x.be')['why'] == 'used', 'a late expired event does not free it')
# the giveaway
J = lambda e, mail, promo, url, dev, uid=None: q("select public.lc155_gw_join('%s', %s, 'link', '%s', '%s', '%s')" % (e, mail, promo, url, dev), uid, *([] if uid else ['anon']))
ok(J('a@b.be', 'true', '', '', 'device-0001').get('ok'), 'a guest joins'); ok(J('a@b.be', 'false', 'My reel <b>', 'https://t.co/x', 'device-0001').get('ok'), 'the same device adds a promo')
ok(PG("select (mail_at is not null)::text || mail_via || promo || promo_url from public.lc155_giveaway where email = 'a@b.be'") == 'truelinkMy reel bhttps://t.co/x', 'both are kept, no HTML')
ok(J('a@b.be', 'false', 'evil', '', 'device-0002').get('reason') == 'sign_in', 'another device cannot change it')
ok(J('nope', 'true', '', '', 'device-0003').get('reason') == 'bad_email' and J('c@b.be', 'true', '', 'javascript:x', 'device-0003').get('reason') == 'bad_url' and J('c@b.be', 'false', '', '', 'device-0003').get('reason') == 'empty', 'bad input is refused')
ok(J('someone@else.be', 'true', '', '', 'device-0009', U1).get('ok') and PG("select count(*) from public.lc155_giveaway where email = 'someone@else.be'") in ('0', 0), 'signed in: always the account e-mail')
r = q("select public.lc155_state()", U1); ok(r['signed_in'] and r['gw']['mail'], 'the state shows my entry')
for k in range(9): r = J('s%d@b.be' % k, 'true', '', '', 'device-0777')
ok(r.get('reason') == 'slow_down', 'at most 8 a day per device')
PG("update public.lc155_cfg set v = v || jsonb_build_object('gw_ends', now() - interval '1 minute') where k = 'offer'"); ok(J('late@b.be', 'true', '', '', 'device-0005').get('reason') == 'closed', 'closed after the end date')
# the hub
ok(q("select public.lc155_save('{\"links\": [{\"label\": \"Christmas\", \"url\": \"\"}, {\"label\": \"Ref\", \"url\": \"https://x.be/a\", \"group\": \"ref\"}], \"extra\": [{\"label\": \"videos\", \"value\": \"12\"}]}')", OWN).get('ok'), 'links and cards saved')
ok(q("select public.lc155_save('{\"links\": [{\"label\": \"Bad\", \"url\": \"javascript:alert(1)\"}]}')", OWN).get('reason') == 'bad_url', 'a bad address is refused')
r = q("select public.lc155_admin()", OWN); ok(len(r['links']) == 2 and r['links'][1]['group'] == 'ref' and r['claims']['paid'] == 1 and len(r['entries']) >= 2, 'the hub has the links, the claims and the entries')
bad = PG("select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like '%lc155%' and p.proname not in ('lc155_state', 'lc155_gw_join') and has_function_privilege('anon', p.oid, 'execute')")
ok(bad in ('0', 0), 'anon may only read the state and join'); ok(PG("select count(*) from information_schema.role_table_grants where table_name like 'lc155%' and grantee in ('anon', 'authenticated')") in ('0', 0), 'no table grants')
G = g['G']; print('\n%d passed, %d failed' % (G['P'], G['F']))
raise SystemExit(1 if G['F'] else 0)
