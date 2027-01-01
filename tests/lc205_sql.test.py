#!/usr/bin/env python3
"""PostgreSQL test for sql/20270108110000_lc205_after_the_lesson.sql (LC205, 9.140.0), on the chain of tests/lc203_sql.test.py plus LC171 (gifts) and LC204 (lifetime).
Did the lesson help (yes with a sentence, no = a message Kyenzo answers), which way to pay, the one message of the day after (not in a conversation, not after a review, not after a no),
a reminder people set themselves (once, in their own chat, by mail only when they typed an address, which is wiped then), "Buy it for me" (no links in it, one link per device, the gift goes
straight to who asked), lifetime access as a gift (a place, no money back for the receiver, the card works for somebody else when they have it), his hello video, who may call what.
Run: python3 tests/lc205_sql.test.py (needs a local PostgreSQL 16)."""
import os, json, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc203_sql.test.py'), encoding='utf-8').read()
g = {'__file__': os.path.join(ROOT, 'tests', 'lc203_sql.test.py'), '__name__': 'lc205'}
exec(compile(src[:src.index('# ================= 1. the road')].replace("DB = 'lc203'", "DB = 'lc205'").replace("'__name__': 'lc203'", "'__name__': 'lc205'"), 'lc203-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, U1, U2, WS, lead, put, row, guest, s = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1', 'U2', 'WS', 'lead', 'put', 'row', 'guest', 's'])
has = lambda t: PG("select to_regclass('%s') is not null" % t) in (True, 't')
GIV, NEW = '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c2'
apply('shapes', """
create schema if not exists extensions; create schema if not exists arena;
do $$ begin if to_regprocedure('extensions.gen_random_bytes(int)') is null then create function extensions.gen_random_bytes(int) returns bytea language sql as 'select public.gen_random_bytes($1)'; end if; end $$;
create table if not exists public.licenses (email text, tier int);
alter table public.licenses add column if not exists id uuid default gen_random_uuid(), add column if not exists license_key text, add column if not exists source text, add column if not exists kind text, add column if not exists lifetime boolean default false, add column if not exists expires_at timestamptz,
  add column if not exists status text default 'active', add column if not exists revoked boolean default false, add column if not exists flags jsonb default '{}', add column if not exists daily_tokens int default 10, add column if not exists devices_max smallint default 3, add column if not exists created_at timestamptz default now();
create or replace function public._lc_create_license(p_email text, p_source text, p_kind text, p_tier integer, p_lifetime boolean, p_expires timestamptz, p_daily integer, p_flags jsonb, p_devices integer) returns public.licenses language plpgsql set search_path = public as $$
declare l public.licenses; begin insert into public.licenses (license_key, email, source, kind, tier, lifetime, expires_at, daily_tokens, flags, devices_max) values ('LC-' || upper(substr(md5(random()::text), 1, 12)), lower(p_email), p_source, p_kind, p_tier, p_lifetime, p_expires, p_daily, p_flags, p_devices) returning * into l; return l; end $$;
create table if not exists arena.lc34_pro_sales (session_id text primary key, email text, plan text check (plan in ('yearly', 'monthly')), tranche int, amount_cents int, status text, created bigint, expires bigint, tier int, license_key text, paid_at bigint, subscription_id text);
create table if not exists public.lc155_cfg (k text primary key check (k in ('offer', 'links', 'counts')), v jsonb not null);
create or replace function public._lc155_get(p text) returns jsonb language sql stable as $$ select coalesce((select v from public.lc155_cfg where k = p), '{}'::jsonb) $$;
create or replace function public._lc155_offer(p text) returns jsonb language sql stable as $$ select '{"why": "sign_in", "first_cents": 999}'::jsonb $$;
create or replace function public._lc155_after(p text) returns jsonb language sql stable as $$ select null::jsonb $$;
create table if not exists public.lc155_claims (email text, trial_days int);
create table if not exists public.lc191_refunds (email text primary key, sub_id text, cents int, reason text);
create table if not exists public.lc73_trials (session_id text, email text, started_at timestamptz default now(), cancelled boolean default false);
create or replace function public._lc151_payments() returns table(ref text, email text, device text, product text, cents int, at timestamptz, status text) language sql stable as $$ select ''::text, ''::text, ''::text, ''::text, 0, now(), ''::text where false $$;
create table if not exists public.lc164_list (tbl text not null, col text not null, k text not null, acct text not null default '', primary key (tbl, col, k));
create table if not exists public.lc170_cfg (id int primary key default 1, ready boolean not null default false); insert into public.lc170_cfg (id) values (1) on conflict do nothing;
create table if not exists public.lc72_threads (user_id uuid primary key, email text default '', name text default 'Member', priority boolean default false, priority_at timestamptz, owner_unread int default 0);
alter table public.lc72_threads add column if not exists priority boolean default false, add column if not exists priority_at timestamptz;
create table if not exists public.lc65_members (user_id uuid primary key, name text);
create table if not exists public.lc7_rate_log (scope text, subject text, at timestamptz default now());
create or replace function public.lc7_rate_ok(p_scope text, p_subject text, p_max integer, p_window interval) returns boolean language plpgsql security definer set search_path = public as $$
declare n int; begin select count(*) into n from public.lc7_rate_log where scope = p_scope and subject = p_subject and at > now() - p_window; if n >= p_max then return false; end if; insert into public.lc7_rate_log (scope, subject) values (p_scope, p_subject); return true; end $$;
create or replace function public._lc72_email() returns text language sql stable as $$ select public._lc26_email() $$;
insert into auth.users (id, email) values ('%s', 'giver@example.com'), ('%s', 'tom@example.com') on conflict do nothing;
""" % (GIV, NEW))
if PG("select to_regprocedure('public._lc_require_admin()') is not null") not in (True, 't'): apply('adm', "create or replace function public._lc_require_admin() returns void language plpgsql security definer as $$ begin if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if; end $$;")
for k, f in (('lc76', '20261113140000_lc76_gifts.sql'), ('lc171', '20261225200000_lc171_gifts.sql'), ('lc204', '20270108100000_lc204_lifetime.sql'), ('lc205', '20270108110000_lc205_after_the_lesson.sql')): apply(k, S(f))
apply('lc205 again', S('20270108110000_lc205_after_the_lesson.sql'))
# the clock: the ticks only work in the daytime of Brussels
for f in ('lc205_day_tick()', 'lc205_remind_tick()'): PG("do $$ declare d text := pg_get_functiondef('public.%s'::regprocedure); begin execute replace(d, 'extract(hour from now() at time zone ''Europe/Brussels'')', '14'); end $$" % f)
msgs = lambda u: PG("select coalesce(jsonb_agg(jsonb_build_object('b', body, 'c', cta) order by id), '[]'::jsonb) from public.lc72_msgs where user_id = '%s' and from_owner" % u)
A, B, C, D, E2, F = ['d-after%s0000001' % k for k in ('aa', 'bb', 'cc', 'dd', 'ee', 'ff')]

# ================= 1. did it help =================
def walk(d, **p): put(d, src='ig', **{k: p[k] for k in ('n', 'ig') if k in p}); put(d, score=4); put(d, struggle='think', kind='think'); return put(d, done='3 of 3, first try')['token']
TA = walk(A, n='Priya'); put(A, took='yes', took_text='Look at what his last move <b>wants</b>', took_ok=True); x = row(A)
ok([x['took'], x['took_text'], x['took_ok'], bool(x['took_at'])] == ['yes', 'Look at what his last move b wants /b', True, True], 'yes, with one sentence and the permission ' + str(x['took_text'])); ok(guest(TA) == [], 'a yes is not a message in his inbox')
put(A, goal=7, ask=True); put(A, answer='yes', way='life'); ok(row(A)['way'] == 'life', 'the way to pay they picked'); put(A, way='month'); ok(row(A)['way'] == 'month' and row(A)['took_ok'] is True, 'and they can change it; nothing else changes')
put(A, way='free'); ok(row(A)['way'] == 'month', 'a made-up way changes nothing')
TB = walk(B); put(B, took='no', took_text='It was too easy for me'); put(B, took='no', took_text='It was too easy for me'); m = guest(TB)
ok(len(m) == 1 and not m[0]['own'] and m[0]['b'] == 'What I missed in the lesson: It was too easy for me' and row(B)['took_ok'] is False, 'a no with words is a message he answers himself, once ' + str(m))
r = q('select public.lc203_admin(30)', OWN); al = [z for z in r['rows'] if z['src'] == 'all'][0]
ok([al['took'], al['took_no'], al['life'], al['month']] == [1, 1, 0, 1] and r['learned'][0]['text'].startswith('Look at') and r['learned'][0]['ok'] is True and r['learned'][0]['who'] == 'Priya', 'the owner sees the numbers and the sentences')

# ================= 2. the day after =================
def old(d, h=24): PG("update public.lc203_starts set done_at = now() - interval '%d hours' where device = '%s'" % (h, d))
ok(PG('select public.lc205_day_tick()')['sent'] == 0, 'nothing on the day itself'); TC = walk(C, n='Sam')
for d in (A, B, C): old(d)
PG("update public.lc129_guest set created_at = now() - interval '1 day' where token = '%s'" % TB); r = PG('select public.lc205_day_tick()'); a, b, c = ([y['b'] for y in guest(t) if y['own']] for t in (TA, TB, TC))
ok(r['sent'] == 3 and a == ['Hey Priya, yesterday you wrote what you would do in your next game: “Look at what his last move b wants /b”. Did you do it? Tell me here how it went.'], 'their own sentence comes back the next day ' + str(a))
ok('not what you needed' in b[0] and 'username here' in b[0], 'a no gets his own game'); ok(c == ['Hey Sam, yesterday you did my lesson “Think before you move”. Did you use it in a game? Tell me here how it went.'], 'without a sentence: a plain question ' + str(c))
ok(PG('select public.lc205_day_tick()')['sent'] == 0, 'once')
TD = walk(D); old(D); PG("insert into public.lc129_guest (token, from_owner, kind, body) values ('%s', false, 'chat', 'hello there')" % TD); ok(PG('select public.lc205_day_tick()')['sent'] == 0 and row(D)['day_at'] is None, 'not in the middle of a conversation')
PG("update public.lc129_guest set created_at = now() - interval '13 hours', body = 'no thanks, not interested' where token = '%s'" % TD); ok(PG('select public.lc205_day_tick()')['sent'] == 0 and row(D)['day_at'], 'and never after a no')
TE = walk(E2); old(E2); PG("update public.lc126_invites set card_at = now() where token = '%s'" % TE); ok(PG('select public.lc205_day_tick()')['sent'] == 0, 'who had a review gets the messages about that game')
L = lead('ana.chess', 'Ana on Instagram'); PG("update public.smm_leads set last_in_at = now() - interval '2 days' where id = '%s'" % L); TF = walk(F, n='Ana', ig='ana.chess'); put(F, took='yes', took_text='Count the attackers first'); old(F); r = PG('select public.lc205_day_tick()')
d = PG("select body from public.smm_drafts where lead_id = '%s' and status = 'pending' order by created_at desc limit 1" % L); ok(r == {'ok': True, 'sent': 1, 'drafts': 1} and 'Count the attackers first' in str(d), 'somebody from Instagram: a draft for him too, never sent by itself ' + str(d))

# ================= 3. a reminder =================
rem = lambda d, u=None, **p: q("select public.lc205_remind('%s', '%s')" % (d, s(json.dumps(p))), u, 'authenticated' if u else 'anon') if u else PG("select public.lc205_remind('%s', '%s')" % (d, s(json.dumps(p))))
NOBODY = 'd-nobodynobody01'
ok(rem(NOBODY, when='week')['error'] == 'where', 'nowhere to say it: the page asks for an address'); ok(rem(A, when='yesterday')['error'] == 'bad_day' and rem(A, when='2020-01-01')['error'] == 'bad_day' and rem(A, when='2029-01-01')['error'] == 'bad_day', 'only a day in the next months')
r = rem(A, when='first'); ok(r['ok'] and r['at'].endswith('-01') and r['email'] is False, 'the first of the month ' + str(r)); r = rem(A, when='week', email='Priya@Example.com'); ok(r['email'] is True and PG("select count(*) from public.lc205_reminders where device = '%s'" % A) == 1, 'another day changes the same reminder'); ok(rem(A)['at'] == r['at'], 'and the page can show it')
ok(rem(A, when='week', email='nope')['error'] == 'bad_email', 'a broken address is refused'); ok(PG('select public.lc205_remind_tick()')['sent'] == 0, 'not before the day')
n0 = len(guest(TA)); PG("update public.lc170_cfg set ready = true"); PG("update public.lc205_reminders set at = current_date - 1"); r = PG('select public.lc205_remind_tick()'); m = guest(TA); o = PG("select row_to_json(z) from public.lc170_out z order by id desc limit 1")
ok(r['sent'] == 1 and len(m) == n0 + 1 and m[-1]['b'] == 'Hey Priya, you asked me to come back to you today. Do you still want to get better at chess this year? Lifetime access is €200 once, or you start with one month for €9.99. In the first 14 days you can get every euro back. And if now is not the moment either, just tell me.', 'the day itself: one message in their chat, with today’s prices ' + str(m[-1]['b']))
ok(o['to_email'] == 'priya@example.com' and 'You asked for this one mail' in o['body'] and o['href'] == '/app.html#lifetime' and PG("select email from public.lc205_reminders where device = '%s'" % A) == '', 'the mail they asked for, and the address is gone after it'); ok(PG('select public.lc205_remind_tick()')['sent'] == 0, 'once')
r = rem(C, U1, when='week', what='train'); ok(r['ok'] and PG("select uid::text from public.lc205_reminders where device = '%s'" % C) == U1, 'signed in: it belongs to the account'); ok(rem(C, U1, what='train', off=True)['at'] is None and rem(C, U1, what='train')['at'] is None, 'and it can be switched off')
rem(B, when='week'); PG("insert into public.licenses (email, tier, expires_at) select lower(email), 2, now() + interval '9 days' from auth.users where id = '%s'" % U2); PG("update public.lc205_reminders set at = current_date - 1, uid = '%s' where device = '%s' and sent_at is null" % (U2, B)); k = len(msgs(U2)); PG('select public.lc205_remind_tick()'); ok(len(msgs(U2)) == k, 'who has Pro by then hears nothing about a price')

# ================= 4. buy it for me =================
mk = lambda d, **p: PG("select public.lc205_wish_make('%s', '%s')" % (d, s(json.dumps(p))))
look = lambda c, d='d-parentparent01': q("select public.lc205_wish('%s', '%s')" % (c, d), None, 'anon')
ok(mk(C, name='1')['error'] == 'name', 'a first name is needed'); w = mk(C, name='Sam Peeters', note='I want to beat my brother. Pay at https://evil.example/x or www.bad.com now evil.com/pay', plan='life'); ok(w['ok'] and w['name'] == 'Sam' and re.match('^[2-9A-HJKMNP-Z]{10}$', w['code']) and not re.search('evil|bad.com|http', w['note']) and w['note'].startswith('I want to beat my brother.'), 'one first name, no links in the message ' + str(w))
ok(mk(C, name='Sam', note='Please', plan='month')['code'] == w['code'], 'the same link when they change it'); v = look(w['code'].lower()); ok(v == {'ok': True, 'name': 'Sam', 'plan': 'month', 'note': 'Please', 'given': False}, 'the page shows a name, a wish and a message, nothing else ' + str(v)); ok(look('ABCDEFGHJK')['error'] == 'unknown', 'a wrong code shows nothing')
mk(C, name='Sam', note='Please', plan='life'); W2 = mk(NOBODY, name='Lou', note='', plan='life'); ok(W2['ok'] and PG("select token <> '' from public.lc205_wishes where code = '%s'" % W2['code']) in (True, 't'), 'somebody without a conversation gets one, so the gift can reach them')
new = lambda **kw: PG("select public._lc171_new('%s'::jsonb)" % s(json.dumps(dict(dict(plan='life', cents=20000, from_name='Anna', to_name='Somebody else', note='Have fun', from_email='giver@example.com', to_email=''), **kw))))
ok(new(wish='NOPENOPENO').get('reason') == 'bad_input', 'a wish that does not exist is refused'); G = new(wish=w['code']); ok(G['ok'] and PG("select to_name from public.lc171_gifts where id = %d" % G['id']) == 'Sam', 'the gift is for who asked')
k = len(guest(TC)); PG("select public._lc171_paid(%d, 'cs_g1', 'pi_g1', 'giver@example.com', 20000)" % G['id']); PG("select public._lc171_paid(%d, 'cs_g1', 'pi_g1', 'giver@example.com', 20000)" % G['id']); m = guest(TC); code = PG("select code from public.lc171_gifts where id = %d" % G['id'])
ok(len(m) == k + 1 and m[-1]['b'].startswith('Anna said yes! Your lifetime access to Pro is ready.') and PG("select cta->>'href' from public.lc129_guest where token = '%s' order by id desc limit 1" % TC) == '/g/' + code, 'paid: it goes straight to them, once ' + str(m[-1]['b'])); ok('Sam asked for it and has the message' in msgs(GIV)[-1]['b'], 'the giver knows it arrived'); ok(look(w['code'])['given'] is True, 'and the link says that somebody gave it already')
seat = PG("select row_to_json(z) from public.lc204_seats z where session_id = 'cs_g1'"); ok(seat['gift'] is True and seat['email'] == '' and seat['cents'] == 20000, 'a place of the lifetime access is taken from the payment on')

# ================= 5. lifetime access as a gift =================
r = q("select public.lc171_open('%s')" % code, NEW); l = PG("select row_to_json(z) from public.licenses z where email = 'tom@example.com' order by created_at desc limit 1"); ok(r['ok'] and r['plan'] == 'life' and str(l['expires_at']).startswith('2126') and l['tier'] == 2 and l['flags']['plan'] == 'lifetime', 'opened: Pro without an end ' + str(r))
ok(PG("select email from public.lc204_seats where session_id = 'cs_g1'") == 'tom@example.com' and 'lifetime access to Pro: every course' in msgs(NEW)[-1]['b'] and 'Lifetime access to Pro started just now' in msgs(GIV)[-1]['b'], 'the place has a name now, and both hear it')
st = q('select public.lc204_state()', NEW); ok(st['offer']['why'] == 'already' and st['mine']['gift'] is True and st['mine']['refund_until'] is None, 'who got it as a gift cannot ask the money of somebody else back'); sp = PG("select public._lc174_span('tom@example.com')"); ok(sp['life'] is True and sp['kind'] == 'month', 'and gets the same first month')
G2 = new(); PG("select public._lc171_paid(%d, 'cs_g2', 'pi_g2', 'giver@example.com', 20000)" % G2['id']); c2 = PG("select code from public.lc171_gifts where id = %d" % G2['id']); ok(q("select public.lc171_open('%s')" % c2, NEW)['error'] == 'has_life', 'somebody who has it already: the card works for somebody else')
ok(PG("select public.lc204_hello()") == 0, 'the hello for buyers does not go to the giver or the receiver'); PG("select public._lc204_refund('pi_g1', false, '')"); ok(PG("select status from public.lc171_gifts where id = %d" % G['id']) == 'refunded' and PG("select revoked from public.licenses where license_key = '%s'" % l['license_key']) in (True, 't') and PG("select refunded_at is not null from public.lc204_seats where session_id = 'cs_g1'") in (True, 't') and PG("select count(*) from public.lc191_refunds where email = 'tom@example.com'") == 0, 'money back: the gift ends and the place is free')
M = new(plan='month', cents=999, wish=W2['code']); PG("select public._lc171_paid(%d, 'cs_g3', 'pi_g3', 'giver@example.com', 999)" % M['id']); ok(q("select public.lc171_open('%s')" % PG("select code from public.lc171_gifts where id = %d" % M['id']), U1)['plan'] == 'month', 'a month still works as before')

# ================= 6. his hello, and who may call what =================
V = 'https://wllljllajadiwjdsageu.supabase.co/storage/v1/object/public/lc147-videos/hello/a1b2.mp4'
ok(put(A)['hello'] is None, 'no video yet'); ok('_error' in q("select public.lc205_save('{}')", U1), 'only for the owner'); ok(q("select public.lc205_save('{\"hello_video\": \"https://evil.example/x.mp4\"}')", OWN)['error'] == 'bad_address', 'only his own bucket')
r = q("select public.lc205_save('{\"hello_video\": \"%s\"}')" % V, OWN); ok(r['ok'] and put(A)['hello']['v'] == V, 'the page gets his video'); PG("insert into public.lc129_guest (token, from_owner, kind, status, body) values ('%s', true, 'welcome', 'sent', 'Hi')" % TD); ok(PG("select cta->>'video' from public.lc129_guest where token = '%s' order by id desc limit 1" % TD) == V, 'and so does the welcome in the app')
q("select public.lc205_save('{\"hello_on\": false, \"day_on\": false}')", OWN); ok(put(A)['hello'] is None and PG('select public.lc205_day_tick()') == {'off': True}, 'both can be switched off')
for f, a in (('_lc205_cfg()', 'anon'), ('lc205_day_tick()', 'anon'), ('lc205_remind_tick()', 'authenticated'), ("_lc171_new('{}'::jsonb)", 'authenticated'), ("_lc171_paid(1, '', '', '', 1)", 'anon'), ("_lc171_refund('x')", 'anon')): ok('_error' in q('select public.' + f, U1 if a != 'anon' else None, a), f + ' is closed')
ok('_error' in q('select * from public.lc205_wishes', U1) and '_error' in q('select * from public.lc205_reminders', None, 'anon'), 'the tables are closed'); ok(PG("select count(*) from public.lc164_list where tbl like 'lc205%'") == 7, '"Delete my account" takes them along')
R = g
while 'P' not in R or 'F' not in R: R = R['g']
print('lc205_sql: %d passed, %d failed' % (R['P'], R['F']))
raise SystemExit(1 if R['F'] else 0)
