#!/usr/bin/env python3
"""PostgreSQL test for sql/20270111100000_lc210_chat_in_app.sql (LC210, 9.144.0), on the chain of tests/lc205_sql.test.py.
The whole talk of his one link stands in the messages: each question with its answer, once, in the order of the talk; their own words stay a message he answers; nothing rings and nothing
is unread because of it; no welcome after it; signed in = the coach chat has it; a broken step never stops the chat. And the message of a training day: five minutes a day for free has its own
words and its own button, goes out once a day, and stops while three stand unread; a schedule of before keeps its words.
Run: python3 tests/lc210_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc205_sql.test.py'), encoding='utf-8').read()
g = {'__file__': os.path.join(ROOT, 'tests', 'lc205_sql.test.py'), '__name__': 'lc210'}
exec(compile(src[:src.index('# ================= 1. did it help')].replace("DB = 'lc205'", "DB = 'lc210'").replace("'__name__': 'lc205'", "'__name__': 'lc210'"), 'lc205-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, U1, put, row, guest, s = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1', 'put', 'row', 'guest', 's'])
t148 = S('20261217200000_lc148_value_results_proof.sql'); i = t148.index('create table if not exists public.lc148_sched ('); j = t148.index('create or replace function public.lc148_sched_set'); e = t148.index('end $$;', j) + 7
apply('lc148 shapes', t148[i:t148.index(');', i) + 2] + '\n' + t148[j:e])
if PG("select to_regprocedure('public._lc139_admin_email(text)') is not null") not in (True, 't'): apply('adm', "create or replace function public._lc139_admin_email(p text) returns boolean language sql as 'select false'")
F = '20270111100000_lc210_chat_in_app.sql'; apply('lc210', S(F)); apply('lc210 again', S(F))
line = lambda t: [('K' if m['own'] else 'P') + ':' + m['b'] for m in guest(t) if m['k'] == 'start']
A, B, C, D, E2 = ['d-chat%s00000001' % k for k in ('aa', 'bb', 'cc', 'dd', 'ee')]

# ================= 1. the talk =================
put(A, src='ig', n='Priya'); r = put(A, score=4); ok(not r['token'], 'a number alone: no conversation yet'); T = put(A, struggle='think', kind='think')['token']
ok(line(T) == ['K:How is your chess improvement going, on a scale of 1 to 10?', 'P:4', 'K:What holds you back the most?', 'P:I blunder and miss things'], 'both questions with her answers ' + str(line(T)))
x = PG("select json_build_object('a', arrived_at is not null, 'w', welcome_at is not null, 'u', guest_unread, 'o', owner_unread) from public.lc126_invites where token = '%s'" % T)
ok(x == {'a': True, 'w': True, 'u': 0, 'o': 0}, 'she is in, nothing is unread, his phone stays quiet ' + str(x))
ar = PG("select public.lc129_arrive('%s', '%s')" % (T, A)); ok(ar['ok'] and not ar['first'] and not any(m['kind'] == 'welcome' for m in ar['messages']) and len(ar['messages']) == 4, 'the app opens the conversation: no "So happy that you made it" after it')
put(A, done='3 of 3, first try'); put(A, took='yes', took_text='I look at his last move', took_ok=True); put(A, goal=7, ask=True); put(A, answer='no'); put(A, answer='no')
ok(line(T)[4:] == ['K:What will you do differently in your next game?', 'P:I look at his last move', 'K:Where do you want your chess to be in three months?', 'P:7', 'K:It takes about an hour a week, and you have to invest in yourself. How do you want to do this?', 'P:Not right now'], 'her sentence, her goal, her no, each once ' + str(line(T)[4:]))
put(A, review=True, u='anna_b', site='chesscom'); m = guest(T)
ok(line(T)[-2:] == ['K:Then let’s look at your own last lost game. What is your username?', 'P:anna_b'] and m[-1]['k'] == 'trigger' and m[-1]['b'] == 'You finished my lesson “Think before you move”: 3 of 3, first try. Now the same with your own games. I look up your last lost game and go through it with you, here in the app.', 'her username, and under it what comes next ' + str(m[-1]))
put(A, review=True); ok(len(guest(T)) == len(m), 'nothing twice'); od = PG("select json_agg(body order by created_at, id) from public.lc129_guest where token = '%s'" % T); ok(od == [z['b'] for z in m], 'in the order of the talk')
ok(any('start' in (z or {}) and 'lesson' in z for z in PG("select json_agg(cta) from public.lc129_guest where token = '%s' and kind = 'trigger'" % T)), 'the lesson is known (LC187 does not say it again)')

# ================= 2. their own words, the way they pay, a change of mind =================
TB = (put(B, src='tt', score=8), put(B, struggle='other', words='I tilt after a loss'))[1]['token']; m = guest(TB)
ok([z['k'] for z in m] == ['start', 'start', 'chat'] and m[2]['b'] == 'What holds me back: I tilt after a loss', 'the number first, then his own words as a message ' + str(m))
ok(PG("select owner_unread from public.lc126_invites where token = '%s'" % TB) == 1, 'and only that one rings'); put(B, answer='yes', way='life'); put(B, way='month')
ok([z for z in line(TB) if z.startswith('P:')] == ['P:8', 'P:All in: once, and it’s mine', 'P:One month first'], 'what he picked, and what he picked after that ' + str(line(TB)))
put(B, review=True); ok(line(TB)[-1] == 'P:I have no account there', 'no account is an answer too')
for k in range(70): PG("select public._lc210_line('%s', 'k%d', 'q', 'a%d')" % (TB, k, k))
ok(PG("select count(*) from public.lc129_guest where token = '%s' and kind = 'start'" % TB) <= 61, 'never an endless list')

# ================= 3. who reads it =================
ms = q('select public.lc129_admin(30)', OWN)
ok(any(t['token'] == T and any(z['kind'] == 'start' and not z['owner'] and z['body'] == '4' for z in t['messages']) for t in ms['threads']), 'Kyenzo reads the whole talk in #dm-funnel')
PG("insert into public.lc166_subs (endpoint, p256dh, auth, device, token, owner, last_msg_at) values ('https://push.example/priya', '%s', '%s', '%s', '%s', false, now() - interval '2 hours') on conflict do nothing" % ('B' * 87, 'a' * 22, A, T))
PG("update public.lc129_guest set created_at = now() - interval '10 minutes' where token = '%s'" % T); PG("update public.lc129_guest set created_at = now() - interval '4 minutes' where token = '%s' and kind = 'trigger'" % T)
bs = [y['body'] for y in PG("select json_agg(row_to_json(x)) from public._lc187_msgs(50) x") or [] if not y['owner']]; ok(not any('scale of 1 to 10' in b or 'holds you back' in b for b in bs), 'her phone never rings with a question of the chat ' + str(bs))
TC = (put(C, score=5), put(C, struggle='time'))[1]['token']; PG("update public.lc126_invites set claimed_uid = '%s', claimed_at = now() where token = '%s'" % (U1, TC)); n = len(guest(TC)); put(C, goal=9)
ok(len(guest(TC)) == n and PG("select count(*) from public.lc72_msgs where user_id = '%s' and body in ('5', 'What holds you back the most?')" % U1) == 2, 'signed in: the coach chat has the talk, the guest chat gets nothing more')
PG("insert into public.lc94_excluded values ('%s') on conflict do nothing" % D); ok(put(D, score=3)['test'] and PG("select count(*) from public.lc203_starts where device = '%s'" % D) == 0, 'a test device still leaves nothing')
apply('break', "alter function public._lc210_line(text, text, text, text) rename to _lc210_line_x"); r = (put(E2, score=6), put(E2, struggle='plans'))[1]; ok(r['ok'] and r['token'], 'a broken talk never stops the chat'); apply('mend', "alter function public._lc210_line_x(text, text, text, text) rename to _lc210_line")

# ================= 4. five minutes a day =================
days = '{0,1,2,3,4,5,6}'; five = '[' + ','.join(['{"title": "Your five minutes", "min": 5, "href": "#today"}'] * 7) + ']'
ok(PG("select public.lc148_sched_set('%s', '%s', '%s', 60, '', '%s', true)" % (A, T, days, five))['ok'], 'every day, on this device'); PG("update public.lc148_sched set hour = 6")
PG("do $$ declare d text := pg_get_functiondef('public.lc148_sched_tick()'::regprocedure); begin execute replace(d, 'extract(hour from loc)::int', '18'); end $$")
ok(PG('select public.lc148_sched_tick()') == 1, 'one message'); m = PG("select row_to_json(x) from (select body, cta, kind from public.lc129_guest where token = '%s' order by id desc limit 1) x" % T)
ok(m['cta'] == {'label': 'Start my five minutes', 'href': '#today'} and 'five minutes' in m['body'].lower() and 'Training day' not in m['body'], 'its own words and the button that starts it ' + str(m)); ok(PG('select public.lc148_sched_tick()') == 0, 'once a day')
seen = set(); DEF = PG("select to_json(pg_get_functiondef('public.lc148_sched_tick()'::regprocedure))")
for k in range(5): PG("update public.lc148_sched set last_day = null"); PG("update public.lc126_invites set guest_unread = 0 where token = '%s'" % T); apply('day %d' % k, DEF.replace('extract(doy from loc)::int', str(200 + k))); PG('select public.lc148_sched_tick()'); seen.add(PG("select to_json(body) from public.lc129_guest where token = '%s' order by id desc limit 1" % T))
apply('day', DEF)
ok(len(seen) == 5, 'not always the same sentence ' + str(len(seen)))
PG("update public.lc126_invites set guest_unread = 3 where token = '%s'" % T); PG("update public.lc148_sched set last_day = null"); ok(PG('select public.lc148_sched_tick()') == 0, 'three unread: silence'); PG("update public.lc126_invites set guest_unread = 0 where token = '%s'" % T); ok(PG('select public.lc148_sched_tick()') == 1, 'she looked: it goes on')
PG("delete from public.lc148_sched"); PG("select public.lc148_sched_set('%s', '%s', '%s', 60, 'See what their last move changed', '[{\"title\": \"Think\", \"min\": 20}]', true)" % (A, T, days)); PG("update public.lc148_sched set hour = 6"); PG('select public.lc148_sched_tick()')
m = PG("select row_to_json(x) from (select body, cta from public.lc129_guest where token = '%s' order by id desc limit 1) x" % T); ok(m['body'].startswith('Training day. Today: ') and 'Your Working Point: See what' in m['body'] and m['cta']['href'] == '#schedule', 'a schedule of before keeps its words ' + str(m))
PG("update public.lc148_sched set last_day = null, sessions = '%s'" % ('[' + ','.join(['{"title": "x", "min": 5, "href": "javascript:alert(1)"}'] * 7) + ']')); PG('select public.lc148_sched_tick()'); ok(PG("select cta ->> 'href' from public.lc129_guest where token = '%s' order by id desc limit 1" % T) == '#schedule', 'only a page of the app behind the button')

# ================= 5. the drafts in his inbox =================
WS, lead = g['WS'], g['lead']; PG("select public._smm_seed_openers('%s')" % WS); fu = PG("select followups from public.smm_openers where workspace_id = '%s' and trigger = 'follow'" % WS) or []
ok([x['text'] for x in fu if x['when'] == 'any'][0].lower().startswith('i hear you. want to see how i can help you?'), 'the follow-up asks whether they want to see it ' + str(fu)[:160])
msg = lambda l, d, b, m: PG("insert into public.smm_messages (workspace_id, lead_id, dir, body, at, origin) values ('%s', '%s', '%s', '%s', now() - interval '%d minutes', 'live')" % (WS, l, d, s(b), m))
draft = lambda l: PG("select json_agg(json_build_object('t', body, 'r', reason) order by created_at desc) from public.smm_drafts where lead_id = '%s' and status = 'pending'" % l) or []
_draft = draft; draft = lambda l: (lambda x: [x] if isinstance(x, dict) else x)(_draft(l))
step = lambda l: PG("select public._lc185_next('%s') ->> 'step'" % l)
Y = lead('yes.chess', 'Yara'); msg(Y, 'out', 'Hey, how is your chess going?', 50); msg(Y, 'in', 'stuck at 900', 40); ok(step(Y) == 'follow', 'an answer to the opener: the follow-up of the opener')
msg(Y, 'out', 'Want to see how I can help you? I will bring you to the right lessons for you, free and paid', 30); msg(Y, 'in', 'yes please', 20); d0 = draft(Y); ok(len(d0) == 1 and '/start/dm/' in d0[0]['t'], 'a yes to it: the draft with the link is there by itself ' + str(d0)[:200])
PG("delete from public.smm_drafts where lead_id = '%s'" % Y); PG("update public.smm_leads set bridge_at = null where id = '%s'" % Y); ok(step(Y) == 'chat', 'the step is the link'); ok(PG("select public._lc185_draft('%s', '%s', 'reply')" % (WS, Y)) == 'chat', 'drafted'); d = draft(Y); tk = PG("select token from public.lc126_invites where lead_id = '%s' order by created_at desc limit 1" % Y)
ok(len(d) == 1 and tk and ('/start/dm/' + tk) in d[0]['t'] and 'two questions' in d[0]['t'].lower() and '{' not in d[0]['t'], 'with her own code in it ' + str(d)); ok(PG("select public._lc185_draft('%s', '%s', 'reply')" % (WS, Y)) != 'chat', 'once')
ok(put('d-chatff00000001', src='dm', tok=tk, score=3)['token'] == tk, 'and that link is her own conversation')
N = lead('no.chess', 'Nico'); msg(N, 'out', 'Want to see how I can help you?', 30); msg(N, 'in', 'no thanks', 20); PG("delete from public.smm_drafts where lead_id = '%s'" % N); ok(PG("select public._lc185_draft('%s', '%s', 'reply')" % (WS, N)) == 'none' and not draft(N), 'a no is a no')
O = lead('old.chess', 'Olaf'); msg(O, 'out', 'What is holding you back from gaining +200 Elo?', 30); msg(O, 'in', 'I blunder a lot', 20); ok(step(O) == 'tried', 'the older question keeps its own road')
r = q("select public.smm_script_save('%s', '{\"chat\": \"Look: {chat_link}\"}')" % WS, OWN); ok(r['ok'] and r['script']['chat'] == 'Look: {chat_link}', 'he can write his own words'); ok(q("select public.smm_script_save('%s', '{\"chat\": \"no link here\"}')" % WS, OWN)['error'] == 'needs_link', 'but the link stays in it'); q("select public.smm_script_save('%s', '{\"chat\": \"\"}')" % WS, OWN)
old = ['Nice, that is a good level to build on. What is holding you back from gaining +200 Elo?', 'My own words']
PG("update public.smm_openers set followups = '%s' where workspace_id = '%s' and trigger = 'like'" % (s(json.dumps([{'when': 'rating', 'text': old[0]}, {'when': 'any', 'text': old[1]}])), WS)); apply('lc210 third', S(F)); fu = PG("select followups from public.smm_openers where workspace_id = '%s' and trigger = 'like'" % WS)
ok('Want to see how I can help you' in fu[0]['text'] and fu[1]['text'] == old[1], 'a standard text gets the new question, his own words stay ' + str(fu))

# ================= 6. who may call what =================
for f in ('_lc210_line(text, text, text, text)', '_lc210_why(text)', '_lc210_talk(uuid)', '_lc203_recap(uuid)', 'lc148_sched_tick()', '_lc187_msgs(integer)'):
    ok(not any(PG("select has_function_privilege('%s', 'public.%s', 'execute')" % (u, f)) in (True, 't') for u in ('anon', 'authenticated')), 'not for visitors: ' + f)
ok(PG("select has_function_privilege('anon', 'public.lc203_put(text, jsonb)', 'execute')") in (True, 't'), 'the chat itself stays open')
R = g
while 'P' not in R or 'F' not in R: R = R['g']
print('lc210_sql: %d passed, %d failed' % (R['P'], R['F']))
raise SystemExit(1 if R['F'] else 0)
