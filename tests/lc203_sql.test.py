#!/usr/bin/env python3
"""PostgreSQL test for sql/20270107100000_lc203_start.sql, 20270107110000_lc203_tidy.sql and 20270107120000_lc203_650.sql (LC203, 9.139.0), on the real chain of tests/lc187_sql.test.py.
The link lanckrietchess.com/start: one row per device, the number, what holds them back, their own words as a message in Kyenzo's DM (his phone list has it), the
result, the wish, yes or no, the payment page. Bad values change nothing, a test device leaves nothing, a stranger's code opens nothing, an Instagram name joins
the person in the inbox. The first message of the DM in the app says what they told him, and nobody is asked for a username twice. The numbers per source are for the owner only. A member's first number and the ones
after it. "Delete my data" takes it along, and the old rows go after 400 days.
Run: python3 tests/lc203_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc187_sql.test.py')).read()
g = {'__file__': os.path.join(ROOT, 'tests', 'lc187_sql.test.py'), '__name__': 'lc203'}
exec(compile(src[:src.index('# ================= 1. a lesson')].replace("DB = 'lc187'", "DB = 'lc203'").replace("'__name__': 'lc187'", "'__name__': 'lc203'"), 'lc187-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, U1, U2, WS, lead, opn = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1', 'U2', 'WS', 'lead', 'opn'])
s = lambda t: t.replace("'", "''")
apply('lc203', S('20270107100000_lc203_start.sql')); apply('lc203 again', S('20270107100000_lc203_start.sql'))
apply('lc203 tidy', S('20270107110000_lc203_tidy.sql')); apply('lc203 tidy again', S('20270107110000_lc203_tidy.sql'))
put = lambda d, **p: PG("select public.lc203_put('%s', '%s')" % (d, s(json.dumps(p))))
row = lambda d: PG("select row_to_json(x) from public.lc203_starts x where device = '%s' order by opened_at desc limit 1" % d)
guest = lambda t: PG("select coalesce(json_agg(json_build_object('own', from_owner, 'k', kind, 'b', body) order by id), '[]') from public.lc129_guest where token = '%s'" % t)
A, B, C, D = 'd-startaaaaaaaaa1', 'd-startbbbbbbbbb2', 'd-startccccccccc3', 'd-startddddddddd4'

# ================= 1. the road, step by step =================
r = put(A, src='IG', n='Priya Sharma', ig='@Priya.Chess'); x = row(A)
ok(r['ok'] and r['name'] == 'Priya' and not r['token'] and [x['source'], x['name'], x['handle'], x['score'], x['token']] == ['ig', 'Priya', 'priya.chess', None, ''], 'opened: where from, her first name, her Instagram name; no conversation yet ' + str(r))
put(A, score=4); r = put(A, score='11', struggle='nonsense'); x = row(A)
ok(x['score'] == 4 and x['score_at'] and x['struggle'] == '' and not x['token'], 'a 4; an 11 or a made-up reason changes nothing')
r = put(A, struggle='think', kind='think'); x = row(A); T = r['token']
i = PG("select row_to_json(x) from public.lc126_invites x where token = '%s'" % T)
ok(T and x['token'] == T and i['kind'] == 'general' and i['opened_device'] == A and i['name'] == 'Priya' and i['source'] == 'start-ig' and i['platform'] == 'instagram', 'what holds her back: now she has a conversation in the DM ' + str({k: i[k] for k in ('kind', 'name', 'source', 'platform')}))
ok(PG("select public.lc136_session('%s', 'start-ig', 'instagram', '', '', null)" % A)['token'] == T, 'the app finds the same conversation on this device')
ok(guest(T) == [], 'a tap is not a message: nothing rings')
put(A, done='3 of 3, first try'); put(A, score=9); put(A, goal=7, ask=True); put(A, answer='maybe'); put(A, answer='yes'); put(A, offer=True); put(A, pay=True); x = row(A)
ok([x['score'], x['goal'], x['result'], x['answer']] == [4, 7, '3 of 3, first try', 'yes'] and all(x[k] for k in ('done_at', 'ask_at', 'answer_at', 'offer_at', 'pay_at')), 'the result, the wish, yes, the offer, the payment page; the first number stays')
ok(PG("select pro_click_at is not null from public.lc126_invites where token = '%s'" % T), 'the one reminder for an open payment knows it')
ok(put(A)['id'] == x['id'] and PG("select count(*) from public.lc203_starts where device = '%s'" % A) == 1, 'one row for this device')

# ================= 2. their own words =================
W = 'I play too much bullet <b>and</b> then I tilt\u0007'
r = put(B, src='tt', score=3); r = put(B, struggle='other', words=W); m = guest(r['token'])
ok(r['token'] and len(m) == 1 and not m[0]['own'] and m[0]['k'] == 'chat' and m[0]['b'].startswith('What holds me back: I play too much bullet') and '<' not in m[0]['b'], 'her own words are a message in the DM, without code in it ' + str(m))
ok(PG("select owner_unread from public.lc126_invites where token = '%s'" % r['token']) == 1, 'and it counts as unread for Kyenzo')
put(B, words=W); ok(len(guest(r['token'])) == 1, 'the same words twice: one message')
ok(put(B, words='honestly my openings')['kind'] == 'openings' and put(B, words='bananas')['kind'] == '', 'words we have a lesson for name that lesson, others do not')
put(B, reach='bob@example.com <x>'); ok(row(B)['reach'] == 'bob@example.com x', 'where he can tell her that the answer is there')
PG("insert into public.lc166_subs (endpoint, p256dh, auth, device, owner, last_msg_at) values ('https://push.example/kyenzo', '%s', '%s', 'd-kyenzophone00009', true, now() - interval '2 hours') on conflict do nothing" % ('B' + 'p' * 86, 'a' * 22))
PG("update public.lc129_guest set created_at = now() - interval '2 minutes' where token = '%s'" % r['token'])
m = PG("select json_agg(row_to_json(x)) from public._lc187_msgs(20) x") or []
ok(any(y['owner'] and 'bullet' in (y['body'] or '') or 'bananas' in (y['body'] or '') for y in m), 'his phone rings with it ' + str([(y['title'], y['body']) for y in m])[:200])

# ================= 3. personal links, test devices, limits =================
L = lead('priya.chess', 'Priya on Instagram'); r = put(C, src='ig', ig='priya.chess', score=5); r = put(C, struggle='time')
ok(row(C)['lead_id'] == L and PG("select lead_id::text from public.lc126_invites where token = '%s'" % r['token']) == L, 'an Instagram name from the inbox: the page and that chat are one person')
E = lead('tom_ig', 'Tom de Vries'); TE = q("select public.smm_learn_link('%s', '%s', 'think')" % (WS, E), OWN)['url'].split('/')[-1]
r = put(D, src='dm', tok=TE, score=6); ok(r['token'] == TE and r['name'] == 'Tom' and row(D)['lead_id'] == E, 'a link with his code: his own conversation and his first name')
r = put('d-strangerstrang5', tok=T, score=2); ok(not r['token'] and r['name'] == '', 'the code of somebody else\'s session gives nothing')
PG("insert into public.lc94_excluded values ('d-ownerownerowner9') on conflict do nothing"); r = put('d-ownerownerowner9', score=3, words='my endgames')
ok(r['ok'] and r['test'] and r['kind'] == 'endgames' and PG("select count(*) from public.lc203_starts where device = 'd-ownerownerowner9'") == 0, 'a test device can do everything and leaves nothing')
ok(put('x')['error'] == 'bad_device' and PG("select public.lc203_put('d-startfffffffff6', '[1]')")['ok'], 'a broken device is refused, a broken body is an empty one')
PG("update public.lc203_starts set calls = 120, calls_at = now() where device = '%s'" % C); ok(put(C, goal=9)['error'] == 'rate' and row(C)['goal'] is None, 'at most 120 calls an hour for a device')
PG("update public.lc203_starts set calls_at = now() - interval '61 minutes' where device = '%s'" % C); ok(put(C, goal=9)['ok'] and row(C)['goal'] == 9, 'and an hour later it goes on')

# ================= 4. into the app =================
m0 = guest(T); r = put(A, review=True, u='priya_chess', site='lichess'); put(A, review=True, u='priya_chess', site='lichess'); m = [y for y in guest(T) if y['own']]
W1 = 'Good to see you here, Priya. You gave your chess a 4 and you want a 7, and you told me you blunder and miss things. You finished my lesson “Think before you move”: 3 of 3, first try.'
ok(len(m) == 1 and m[0]['b'] == W1, 'the first message of the DM says what she told him, once (it came with the payment page) ' + str(m))
i = PG("select row_to_json(x) from public.lc126_invites x where token = '%s'" % T)
ok([i['username'], i['site']] == ['priya_chess', 'lichess'] and i['lead_id'] == L and row(A)['lead_id'] == L, 'her username is known in the conversation, and it is the same Priya as in the inbox')
r = PG("select public.lc129_arrive('%s', '%s')" % (T, A)); ok(r['ok'] and not r['first'] and [y['kind'] for y in r['messages'] if y['owner']] == ['trigger'], 'the app does not ask for the username again')
run = opn('think', T, A, 'start-ig')['run']; PG("select public.lc187_done('%s', '%s', 'think', '', '{\"after\": \"3 of 3, first try\"}')" % (run, A)); r = PG("select public.lc187_attach('%s', '%s')" % (A, T)); ok(r['ok'] and r['lines'] == 0, 'and the line about the lesson does not come a second time')
E2 = 'd-startnolesson08'; r = put(E2, src='yt', score=8); r = put(E2, struggle='review'); put(E2, review=True, u='yt_viewer', site='chesscom'); m = guest(r['token'])
ok(PG("select source || '|' || display_name from public.smm_leads where id = '%s'" % row(E2)['lead_id']) == 'app_link|yt_viewer', 'somebody new: a person in the inbox with that username')
ok(len(m) == 1 and m[0]['b'] == 'Good to see you here. You gave your chess an 8, and you told me you don\'t know why you lose. Now the same with your own games.', 'straight to the review: the same line without a lesson ' + str(m))
r = put(D, review=True, u='tom_d', site='chesscom'); ok(PG("select username from public.lc126_invites where token = '%s'" % TE) == 'tom_d' and PG("select count(*) from public.lc126_invites where opened_device = '%s' and kind = 'general'" % D) == 0, 'a personal link keeps its own conversation')

# ================= 5. the owner's numbers =================
r = q('select public.lc203_admin(30)', OWN); a = [x for x in r['rows'] if x['src'] == 'all'][0]; ig = [x for x in r['rows'] if x['src'] == 'ig'][0]
ok(r['ok'] and [a['opened'], a['score'], a['struggle'], a['done'], a['ask'], a['yes'], a['offer'], a['pay'], a['paid']] == [7, 6, 4, 1, 1, 1, 1, 1, 0] and ig['opened'] == 2, 'how many at every step, and per place ' + str(a))
ok(r['why'] == {'think': 1, 'other': 1, 'time': 1, 'review': 1} and r['words'][0]['words'] and r['words'][0]['reach'] == 'bob@example.com x' and r['words'][0]['answered'] is False, 'what holds people back, and their own words ' + str(r['why']))
tb = r['words'][0]['token']; PG("select public._lc129_deliver('%s', 'owner', 'Play slower games first', null, 'sent')" % tb); PG("update public.lc129_guest set created_at = now() + interval '1 second' where token = '%s' and from_owner" % tb)
ok(q('select public.lc203_admin(30)', OWN)['words'][0]['answered'] is True, 'answered shows when he wrote back')
PG("insert into public.lc94_funnel (aid, step) values ('%s', 'paid')" % A); r = q('select public.lc203_admin(30)', OWN)
ok([x for x in r['rows'] if x['src'] == 'all'][0]['paid'] == 1 and [x for x in r['last'] if x['who'] == 'Priya'][-1]['paid'], 'and who paid')
bad = q('select public.lc203_admin(30)', U1); ok('_error' in bad if isinstance(bad, dict) else True, 'not for a member')
an = PG("select has_function_privilege('anon', 'public.lc203_admin(int)', 'execute')::int + has_function_privilege('anon', 'public.lc203_mark(int)', 'execute')::int + has_function_privilege('anon', 'public._lc203_paid(public.lc203_starts)', 'execute')::int + has_table_privilege('anon', 'public.lc203_starts', 'select')::int")
ok(an == 0 and not PG("select (has_function_privilege('anon', 'public.lc203_tick()', 'execute') or has_function_privilege('authenticated', 'public._lc187_msgs(int)', 'execute'))::int") and PG("select has_function_privilege('anon', 'public.lc203_put(text, jsonb)', 'execute')"), 'a visitor can only send his own answers')

# ================= 6. a lesson that was sent by itself, and his phone after a yes =================
F = 'd-startlesson0009'; r = put(F, src='lesson', kind='endgames', done='6 of 6 in 21 s'); T6 = r['token']; r = put(F, score=5); r = put(F, goal=8, ask=True); x = row(F)
ok(T6 and [x['score'], x['goal'], x['struggle'], x['kind']] == [5, 8, '', 'endgames'], 'the number comes after the lesson here, and there is a conversation from the finished lesson on ' + str(r))
put(F, score=9); ok(row(F)['score'] == 5, 'and it stays the first number')
r = q('select public.lc203_admin(30)', OWN); a2 = [x for x in r['rows'] if x['src'] == 'all'][0]; le = [x for x in r['rows'] if x['src'] == 'lesson'][0]
ok(a2['opened'] == a['opened'] and [le['done'], le['score'], le['yes']] == [1, 1, 0], 'a line of its own in the numbers, and the road of /start stays the road of /start ' + str(le))
tick = lambda: PG('select public.lc203_tick()')['told']; note = lambda: PG("select coalesce(json_agg(json_build_object('ref', ref, 'b', body) order by at), '[]') from public.lc187_notes where ref like 'start-%' and at > now() - interval '1 hour'")
g['apply']('awake', "create or replace function public._lc187_awake() returns boolean language sql stable as $x$ select true $x$;")
put(F, answer='yes'); ok(tick() == 0, 'a yes of just now: he still gets the time to pay')
PG("update public.lc203_starts set answer_at = now() - interval '11 minutes' where device in ('%s', '%s')" % (F, A))
ok(tick() == 1 and note() == [{'ref': 'start-' + row(F)['id'], 'b': 'Not paid yet. Write in the chat now, that helps the most.'}] and tick() == 0, 'ten minutes later without a payment: one message for his phone, once; who paid (Priya) gives none ' + str(note()))
PG("update public.lc187_notes set at = now() - interval '1 minute' where ref like 'start-%' and at > now() - interval '1 hour'"); PG("update public.lc166_subs set last_msg_at = now() - interval '10 minutes'")
m = [y for y in PG("select json_agg(row_to_json(x)) from public._lc187_msgs(20) x") or [] if y['owner']]
ok(m and m[0]['title'].endswith(' said yes to the first month') and m[0]['url'] == '/app.html?src=push#lesson-links' and m[0]['body'].startswith('Not paid yet'), 'what his phone says, and the page it opens ' + str([(y['title'], y['url']) for y in m]))
put(C, answer='yes', src='ig'); PG("update public.lc203_starts set answer_at = now() - interval '11 minutes' where device = '%s'" % C); tick(); ok(any('Write to @priya.chess on Instagram now' in y['b'] for y in note()), 'somebody whose Instagram we know: write there')
apply('pay', """create table if not exists public.lc65_members (user_id uuid primary key, name text); create or replace function public._lc139_admin_email(p_email text) returns boolean language sql immutable as $x$ select lower(p_email) = 'kyenzo@example.com' $x$; create table if not exists public.t_pay (ref text, email text, device text, product text, cents int, at timestamptz, status text);
create or replace function public._lc151_payments() returns table(ref text, email text, device text, product text, cents int, at timestamptz, status text) language sql stable as $x$ select * from public.t_pay $x$;
create table if not exists public.lc73_trials (session_id text, email text, started_at timestamptz, cancelled boolean not null default false);
insert into public.t_pay values ('app:cs_1', 'priya@example.com', '%s', 'pro', 999, now() - interval '3 minutes', 'paid'), ('sub:renewal:9', 'tom@example.com', '', 'pro', 3900, now() - interval '1 hour', 'paid'), ('link:cs_2', 'old@example.com', '', 'book', 999, now() - interval '3 days', 'paid'), ('app:cs_3', 'x@example.com', '', 'pro', 999, now(), 'refunded'), ('app:cs_4', 'kyenzo@example.com', '', 'pro', 999, now(), 'paid');
insert into public.lc73_trials (session_id, email, started_at) values ('cs_t1', 'lena@example.com', now() - interval '2 minutes');""" % A)
r = PG('select public.lc203_tick()'); m = PG("select json_object_agg(ref, body) from public.lc187_notes where ref like 'sale-%'")
ok(r.get('sales') == 3 and m['sale-app:cs_1'].startswith('Priya bought a month of Pro\n€9.99. Say hello now') and m['sale-sub:renewal:9'].startswith('tom… stays another month of Pro') and m['sale-trial:cs_t1'].startswith('len… started the free days of Pro\nSay hello'), 'a sale, a renewal and somebody who starts the free days: his phone, by name when we know it; not a refund, not an old one, not his own test ' + str(m or r))
PG("update public.lc187_notes set at = now() - interval '30 seconds' where ref = 'sale-app:cs_1'"); PG("update public.lc187_notes set at = now() - interval '20 minutes' where ref <> 'sale-app:cs_1'")
m = [y for y in PG("select json_agg(row_to_json(x)) from public._lc187_msgs(20) x") or [] if y['owner']]
ok(m and m[0]['title'] == 'Priya bought a month of Pro' and m[0]['body'] == '€9.99. Say hello now, and ask what this month should do for them.' and m[0]['url'].endswith('#coach-chat'), 'what it says, and where it leads ' + str([(y['title'], y['body'], y['url']) for y in m]))
ok(PG('select public.lc203_tick()')['sales'] == 0, 'once per payment')
g['apply']('asleep', "create or replace function public._lc187_awake() returns boolean language sql stable as $x$ select false $x$;")
put(D, answer='yes'); PG("update public.lc203_starts set answer_at = now() - interval '11 minutes' where device = '%s'" % D); ok(tick() == 0, 'not at night')

# ================= 7. the same question later =================
PG("update public.lc126_invites set claimed_uid = '%s', claimed_at = now(), claimed_email = 'u1@x.be' where token = '%s'" % (U1, T))
r = q('select public.lc203_mine()', U1); ok(r['ok'] and r['first']['score'] == 4 and r['first']['goal'] == 7 and r['marks'] == [], 'his first number is known after he signed in ' + str(r))
r = q('select public.lc203_mark(6)', U1); r = q('select public.lc203_mark(7)', U1); ok(len(r['marks']) == 1 and r['marks'][0]['score'] == 7 and q('select public.lc203_mark(12)', U1)['error'] == 'bad_score', 'a new number: one a day, the last one counts')
ok(q('select public.lc203_mine()', U2)['first'] is None, 'somebody else sees nothing of it')

# ================= 8. 650, not 630 =================
PG("update public.lc129_cfg set settings = jsonb_set(coalesce(settings, '{}'::jsonb), '{lc138}', '{\"wait_body\": \"one of my students gained 630 Elo in 2 months. {name}\"}')")
apply('lc203 650', S('20270107120000_lc203_650.sql')); apply('lc203 650 again', S('20270107120000_lc203_650.sql'))
t_ = str(PG('select public._lc187_follow_cfg()')) + str(PG('select settings from public.lc129_cfg limit 1')); ok('630' not in t_ and 'In two months he gained 650 Elo on Chess.com' in t_ and 'gained 650 Elo in 2 months. {name}' in t_, 'the climb of Mathijs is 650 points in every text that goes out')
ok(not PG("select has_function_privilege('anon', 'public._lc187_follow_cfg()', 'execute')::int"), 'and nobody got more rights by it')

# ================= 9. gone =================
if PG("select count(*) from pg_proc where proname = '_lc164_wipe'"):
    PG("select public._lc164_wipe('%s', 'u1@x.be', '%s')" % (U1, A)); ok(PG("select count(*) from public.lc203_starts where device = '%s'" % A) == 0 and PG("select count(*) from public.lc203_marks where uid = '%s'" % U1) == 0, '"Delete my account" takes the answers and the numbers along')
PG("update public.lc203_starts set opened_at = now() - interval '401 days' where device = '%s'" % B); n = PG('select public.lc203_purge()'); ok(n == 1 and row(C), 'after 400 days a row goes, a newer one stays')
R = g
while 'P' not in R or 'F' not in R: R = R['g']
print('lc203_sql: %d passed, %d failed' % (R['P'], R['F']))
raise SystemExit(1 if R['F'] else 0)
