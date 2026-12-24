#!/usr/bin/env python3
"""PostgreSQL test for sql/20261225200000_lc171_gifts.sql (LC171): a gift that is a surprise. The price and the code are the server's; no code before it is
paid; paid once, whatever Stripe repeats; the giver hears it, the receiver hears nothing; what the card shows holds no e-mail address; who signs in with
the typed address finds it waiting; the time starts at opening (after the Pro somebody already has), once, for one account; one gift month per account;
then the messages go to the receiver; the thank-you of LC76 works; money back ends it; a deleted account leaves only the payment.
Run: python3 tests/lc171_sql.test.py (needs a local PostgreSQL 16)."""
import os, json, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc132_sql.test.py')).read()
setup = src[:src.index('# ---------- style and default openers ----------')].replace("DB = 'lc132'", "DB = 'lc171'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc132_sql.test.py'), '__name__': 'lc171'}
exec(compile(setup, 'lc132-setup', 'exec'), g)
apply, S, q, PG, ok, U1, U2, OWN = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'U1', 'U2', 'OWN'])
GIV, NEW = '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c2'
apply('live shapes', """
create schema if not exists extensions; create or replace function extensions.gen_random_bytes(int) returns bytea language sql as $$ select public.gen_random_bytes($1) $$;
create table if not exists public.lc72_threads (user_id uuid primary key, email text not null default '', name text not null default 'Member', last_at timestamptz not null default now(), last_body text not null default '', owner_unread int not null default 0, member_unread int not null default 0);
alter table public.licenses add column if not exists id uuid default gen_random_uuid(), add column if not exists license_key text, add column if not exists daily_tokens int default 10, add column if not exists devices_max smallint default 3, add column if not exists status text not null default 'active';
update public.licenses set license_key = 'OLD-' || md5(email), expires_at = now() + interval '20 days';
create or replace function public._lc_create_license(p_email text, p_source text, p_kind text, p_tier integer, p_lifetime boolean, p_expires timestamptz, p_daily integer, p_flags jsonb, p_devices integer) returns public.licenses language plpgsql set search_path = public as $$
declare l public.licenses; begin insert into public.licenses (license_key, email, source, kind, tier, lifetime, expires_at, daily_tokens, flags, devices_max) values ('LC-' || upper(substr(md5(random()::text), 1, 12)), lower(p_email), p_source, p_kind, p_tier, coalesce(p_lifetime, false), p_expires, p_daily, coalesce(p_flags, '{}'), p_devices) returning * into l; return l; end $$;
create table if not exists public.lc7_rate_log (scope text, subject text, at timestamptz default now());
create or replace function public.lc7_rate_ok(p_scope text, p_subject text, p_max integer, p_window interval) returns boolean language plpgsql security definer set search_path = public as $$
declare n int; begin select count(*) into n from public.lc7_rate_log where scope = p_scope and subject = p_subject and at > now() - p_window; if n >= p_max then return false; end if; insert into public.lc7_rate_log (scope, subject) values (p_scope, p_subject); return true; end $$;
create or replace function public._lc72_email() returns text language sql stable as $$ select public._lc26_email() $$;
create table if not exists public.lc170_cfg (id int primary key default 1, ready boolean not null default false); insert into public.lc170_cfg (id) values (1) on conflict do nothing;
insert into auth.users (id, email) values ('%s', 'giver@example.com'), ('%s', 'tom@example.com') on conflict do nothing;
""" % (GIV, NEW))
apply('lc76', S('20261113140000_lc76_gifts.sql'))
apply('lc171', S('20261225200000_lc171_gifts.sql')); apply('lc171 again', S('20261225200000_lc171_gifts.sql'))
DEV = "'d-lookaaaaaaaa'"
J = lambda o: json.dumps(o).replace("'", "''")
T = lambda v: v in ('t', 'true', 'True', True)
def new(**kw):
    p = dict(plan='year', cents=19950, from_name='Anna', to_name='Tom', note='Beat me in 2027 <b>!</b>', from_email='Giver@Example.com', to_email='Tom@Example.com'); p.update(kw)
    return PG("select public._lc171_new('%s'::jsonb)" % J(p))
def code(i): return PG("select code from public.lc171_gifts where id = %d" % i)
def msgs(uid): return PG("select coalesce(jsonb_agg(jsonb_build_object('b', body, 'c', cta) order by id), '[]'::jsonb) from public.lc72_msgs where user_id = '%s' and from_owner" % uid)

ok(new(plan='life').get('reason') == 'bad_input' and new(from_email='nope').get('reason') == 'bad_email' and new(to_email='a@b').get('reason') == 'bad_recipient', 'a wrong plan or address is refused')
a = new(); i = a['id']; K = a['key']; C = code(i)
ok(a['ok'] and re.match(r'^[0-9a-f]{40}$', K) and re.match(r'^[2-9A-HJKMNP-Z]{12}$', C) and 'code' not in a, 'a new gift: a key for the giver, no code before it is paid')
ok('_error' in q("select public._lc171_new('{}'::jsonb)", U1) and '_error' in q("select public._lc171_paid(1, 'x', 'y', 'z@z.zz', 1)", None, 'anon') and '_error' in q("select code from public.lc171_gifts", U1), 'the browser can neither make, pay nor read a gift')
v = q("select public.lc171_card('%s')" % K, None, 'anon')['gift']; ok(v['status'] == 'new' and v['code'] is None and v['note'] == 'Beat me in 2027 b!/b' and v['to_email'] == 'tom@example.com', 'the giver sees it unpaid, without the code, and no tags: ' + json.dumps(v)[:200])
ok(q("select public.lc171_look('%s', %s)" % (C, DEV), None, 'anon').get('error') == 'unknown', 'an unpaid card opens nothing')
ok(q("select public.lc171_mine()", GIV)['gifts'] == [], 'an unfinished checkout is no gift')

p = PG("select public._lc171_paid(%d, 'cs_1', 'pi_1', 'Giver@Example.com', 19950)" % i); p2 = PG("select public._lc171_paid(%d, 'cs_1', 'pi_1', 'giver@example.com', 19950)" % i); p3 = PG("select public._lc171_paid(%d, 'cs_other', 'pi_9', 'giver@example.com', 1)" % i)
ok(p['ok'] and p2['ok'] and p2['again'] and not p3['ok'] and PG("select cents from public.lc171_gifts where id = %d" % i) == 19950, 'paid once, whatever Stripe repeats')
m = msgs(GIV); ok(len(m) == 1 and 'Your gift for Tom is ready' in m[0]['b'] and m[0]['c']['href'] == '/gift?k=' + K, 'the giver hears it in the chat, with the way to the card'); ok(msgs(NEW) == [], 'the receiver hears nothing: it stays a surprise')
ok(PG("select count(*) from public.licenses where source = 'gift'") == 0, 'no licence yet: the time has not started')
ok(q("select public.lc171_card('%s')" % K, None, 'anon')['gift']['code'] == C and len(q("select public.lc171_mine()", GIV)['gifts']) == 1 and q("select public.lc171_mine()", U1)['gifts'] == [], 'now the giver has the code, on this page and in the account, nobody else')
r = q("select public.lc171_edit('%s', '%s'::jsonb)" % (K, J(dict(from_name='Anna', to_name='Tommy', note='For you', to_email='tom@example.com'))), None, 'anon'); ok(r['ok'] and r['gift']['to_name'] == 'Tommy', 'the name can still change'); ok(q("select public.lc171_edit('%s', '%s'::jsonb)" % (K, J(dict(to_email='x'))), None, 'anon')['error'] == 'bad_recipient' and q("select public.lc171_edit('nokey', '{}'::jsonb)", None, 'anon')['error'] == 'unknown', 'not with a wrong address or key')
l = q("select public.lc171_look('%s-%s-%s', %s)" % (C[:4].lower(), C[4:8].lower(), C[8:].lower(), DEV), None, 'anon'); ok(l['state'] == 'ready' and l['from_name'] == 'Anna' and l['to_name'] == 'Tommy' and l['plan'] == 'year' and '@' not in json.dumps(l), 'the card in small letters with dashes: what is inside, no e-mail address: ' + json.dumps(l))
ok(q("select public.lc171_card('%s')" % K, None, 'anon')['gift']['seen'] is True, 'the giver sees that the card was looked at'); ok(q("select public.lc171_look('ZZZZZZZZZZZZ', %s)" % DEV, None, 'anon')['error'] == 'unknown' and q("select public.lc171_look('%s', 'x')" % C, None, 'anon')['error'] == 'bad_device', 'another code: unknown')
ok(q("select public.lc171_waiting()", NEW)['codes'] == [C] and q("select public.lc171_waiting()", U1)['codes'] == [], 'who signs in with that address finds it waiting, nobody else')

PG("update public.lc171_gifts set paid_at = now() - interval '40 days' where id = %d" % i)
ok('_error' in q("select public.lc171_open('%s')" % C, None, 'anon'), 'opening needs an account'); o = q("select public.lc171_open('%s')" % C, NEW)
ok(o['ok'] and o['from_name'] == 'Anna' and o['can_thank'] and not o['later'] and T(PG("select abs(extract(epoch from (until - (now() + interval '1 year')))) < 120 from public.lc171_gifts where id = %d" % i)), 'the year starts at opening, not at paying (40 days ago): ' + json.dumps(o))
lic = PG("select jsonb_build_object('t', tier, 's', source, 'e', email, 'f', flags, 'k', license_key) from public.licenses where source = 'gift'"); ok(lic['t'] == 2 and lic['e'] == 'tom@example.com' and lic['f']['from'] == 'giver@example.com' and lic['k'] == o['gkey'], 'the licence is on the account of the receiver')
m = msgs(GIV); ok(len(m) == 2 and 'Tommy opened your gift' in m[1]['b'] and 'nothing renews' in m[1]['b'], 'the giver hears that it was opened: ' + m[-1]['b'][:90]); m = msgs(NEW); ok(len(m) == 1 and 'Anna gave you a year of Pro' in m[0]['b'] and m[0]['c']['href'] == '#system', 'from now on the receiver has his own messages: ' + m[0]['b'][:90])
o2 = q("select public.lc171_open('%s')" % C, NEW); o3 = q("select public.lc171_open('%s')" % C, U1); ok(o2['ok'] and o2['again'] and o2['until'] == o['until'] and o3['error'] == 'opened' and PG("select count(*) from public.licenses where source = 'gift'") == 1, 'a second tap changes nothing, another account cannot open it')
ok(q("select public.lc171_look('%s', %s)" % (C, DEV), NEW)['state'] == 'mine' and q("select public.lc171_look('%s', %s)" % (C, DEV), None, 'anon') == {'ok': True, 'state': 'opened'} and q("select public.lc171_waiting()", NEW)['codes'] == [], 'afterwards: mine for him, "already opened" for others')
ok(q("select public.lc171_edit('%s', '{}'::jsonb)" % K, None, 'anon')['error'] == 'opened', 'an opened gift does not change any more')
c = q("select public.lc76_gift_check()", NEW); ok(c['gift']['seen'] is True and c['gift']['from_name'] == 'Anna' and q("select public.lc76_gift_thanks('%s', 'Thank you!', 'Tom')" % o['gkey'], NEW)['ok'] and q("select public.lc76_gift_check()", GIV)['thanks'][0]['body'] == 'Thank you!', 'the thank-you reaches the giver, no second pop-up')

ok(q("select public.lc171_card('%s')" % K, None, 'anon')['gift']['thanks'] == 'Thank you!', 'and stands on the gift page, also for a giver without an account')

b = new(to_email='', to_name='', from_name='', cents=999, plan='month'); PG("select public._lc171_paid(%d, 'cs_2', 'pi_2', 'giver@example.com', 999)" % b['id']); o = q("select public.lc171_open('%s')" % code(b['id']), U2)
ok(o['ok'] and o['later'] is True and T(PG("select abs(extract(epoch from (until - ((now() + interval '20 days') + interval '1 month')))) < 200 from public.lc171_gifts where id = %d" % b['id'])), 'somebody with 20 days of Pro left loses none of them; no name typed is fine')
b2 = new(plan='month', cents=999); PG("select public._lc171_paid(%d, 'cs_3', 'pi_3', 'giver@example.com', 999)" % b2['id']); C2 = code(b2['id']); ok(q("select public.lc171_open('%s')" % C2, U2)['error'] == 'month_once' and q("select public.lc171_open('%s')" % C2, U1)['ok'], 'one gift month per account; the card still works for somebody else')

e5 = new(account='anna@x.be', from_email='other@example.com'); PG("select public._lc171_paid(%d, 'cs_9', 'pi_9', 'other@example.com', 19950)" % e5['id']); ok(len(q("select public.lc171_mine()", U1)['gifts']) == 1 and len(msgs(U1)) >= 1 and PG("select from_email from public.lc171_gifts where id = %d" % e5['id']) == 'other@example.com', 'a member who pays with another address still finds it in the app')
d = new(); PG("select public._lc171_paid(%d, 'cs_4', 'pi_4', 'giver@example.com', 19950)" % d['id']); C4 = code(d['id']); ok(T(PG("select public._lc171_refund('pi_4')")) and q("select public.lc171_look('%s', %s)" % (C4, DEV), None, 'anon')['state'] == 'gone' and q("select public.lc171_open('%s')" % C4, U1)['error'] == 'gone', 'money back before opening: the card stops')
ok(T(PG("select public._lc171_refund('pi_1')")) and T(PG("select revoked from public.licenses where license_key = '%s'" % lic['k'])) and not T(PG("select public._lc171_refund('pi_unknown')")) and not T(PG("select public._lc171_refund('')")), 'money back after opening: Pro ends; another payment is left alone')
# the two reminders
PG("update public.lc171_gifts set until = now() + interval '2 days', opened_uid = '%s', opened_email = 'anna@x.be', from_name = 'Bo' where session_id = 'cs_3'" % U1); PG("update public.licenses set expires_at = now() + interval '2 days' where license_key = (select license_key from public.lc171_gifts where session_id = 'cs_3')")
n0 = len(msgs(U1)); PG("update public.lc171_gifts set paid_at = now() - interval '8 days' where session_id = 'cs_9'"); r = PG("select public._lc171_tick()"); m = msgs(U1)
ok(r == {'nudged': 1, 'ending': 1} and len(m) == n0 + 2 and any('still wrapped' in x['b'] for x in m) and any('from Bo ends on' in x['b'] and 'nothing renews' in x['b'] for x in m), 'a week later the giver hears it is still wrapped, three days before the end the receiver hears that: ' + json.dumps(r))
ok(PG("select public._lc171_tick()") == {'nudged': 0, 'ending': 0}, 'each of them once')
PG("update public.lc171_gifts set ending_at = null where session_id = 'cs_3'"); PG("insert into public.licenses (license_key, email, source, kind, tier, expires_at) values ('GOON', 'anna@x.be', 'stripe', 'sub', 2, now() + interval '30 days')")
ok(PG("select public._lc171_tick()") == {'nudged': 0, 'ending': 0}, 'who already goes on gets no reminder'); ok('_error' in q("select public._lc171_tick()", U1), 'not callable from the browser')
ok(PG("select count(*) from public.lc170_out") == 0, 'no mail server: nothing piles up'); PG("update public.lc170_cfg set ready = true"); f = new(); PG("select public._lc171_paid(%d, 'cs_5', 'pi_5', 'guest@example.com', 19950)" % f['id']); r = PG("select jsonb_agg(jsonb_build_object('t', to_email, 's', subject, 'h', href)) from public._lc170_out_due(10)")
ok(len(r) == 1 and r[0]['t'] == 'guest@example.com' and r[0]['s'] == 'Your gift for Tom is ready', 'with a mail server a giver without an account hears it by mail, the receiver does not: ' + json.dumps(r))
ok('_error' in q("select public.lc171_admin()", U1), 'the list is for the owner'); r = q("select public.lc171_admin()", OWN); ok(r['paid'] == 4 and r['opened'] == 2 and r['refunded'] == 2 and len(r['rows']) == 6, 'the owner sees them: ' + json.dumps({k: r[k] for k in ('paid', 'opened', 'refunded', 'cents')}))
PG("delete from auth.users where id = '%s'" % NEW); ok(T(PG("select opened_uid is null and opened_email is null and to_email = '' and to_name = '' and note = '' and cents = 19950 and from_email = 'giver@example.com' from public.lc171_gifts where id = %d" % i)), 'a deleted account leaves only the payment of the giver')
for k in range(60): q("select public.lc171_look('ZZZZZZZZZZZZ', 'd-guessaaaaaaa')", None, 'anon')
ok(q("select public.lc171_look('%s', 'd-guessaaaaaaa')" % C2, None, 'anon')['error'] == 'rate_limited', 'guessing codes stops after 60 tries an hour')
print('%d passed, %d failed' % (g['P'], g['F'])); raise SystemExit(1 if g['F'] else 0)
