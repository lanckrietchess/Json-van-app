#!/usr/bin/env python3
"""PostgreSQL test for sql/20261209100000_lc129_dm_funnel_triggers.sql (LC129, 9.95.0), on top of the LC126 SQL (same fixtures as tests/lc126_sql.test.py).
Arrival through the invite: the welcome once, the lead tagged; the card + the Trimbot draft; exactly 3 minutes later the feedback as a
draft (default) or sent (auto); the follow-up after the real send; trigger words for guests and members (exact, in capitals, not in a
sentence in lower case, cooldown, hourly cap, never on our own messages); claiming moves the guest thread into the coach chat and does
not post the hello card twice; the admin functions are admin only; the anon functions need the token.
Run: python3 tests/lc129_sql.test.py (needs a local PostgreSQL 16)."""
import os, subprocess, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc126_sql.test.py')).read()
exec(src[src.index('ROOT = '):src.index('def psql')])          # SQL (lc126), U1.., WS.., SETUP
SQL129 = open(os.path.join(ROOT, 'sql', '20261209100000_lc129_dm_funnel_triggers.sql')).read()
DB = 'lc129'
def psql(args, text): return subprocess.run(['su', 'postgres', '-c', 'psql ' + args], input=text, capture_output=True, text=True)
subprocess.run(['pg_ctlcluster', '16', 'main', 'start'], capture_output=True)
psql('-q -c "drop database if exists %s" -c "create database %s"' % (DB, DB), '')
for name, text in (('setup', SETUP), ('lc126', SQL), ('lc129', SQL129), ('lc129 again', SQL129)):
    r = psql('-q -d %s -v ON_ERROR_STOP=1' % DB, text); assert r.returncode == 0, name + ': ' + r.stderr
P = 0; F = 0
def ok(c, m):
    global P, F
    c = bool(c); P += c; F += (not c); print(('PASS ' if c else 'FAIL ') + m)
def q(sql, uid=None, role='authenticated'):
    pre = ("set role %s; select set_config('test.uid','%s',false);" % (role, uid or '')) if role != 'postgres' else ''
    r = psql('-q -t -A -d %s -v ON_ERROR_STOP=1' % DB, pre + sql)
    if r.returncode: return {'_error': r.stderr.strip()}
    out = [l for l in r.stdout.strip().split('\n') if l.strip() and l.strip() != 'SET' and l.strip() != (uid or '')]
    v = out[-1] if out else ''
    try: return json.loads(v)
    except Exception: return v
J = lambda o: json.dumps(o).replace("'", "''")
CARD = {'fen': 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'from': 'h5', 'to': 'f7', 'bfrom': 'd2', 'bto': 'd3', 'san': 'Qxf7+?', 'best': 'd3', 'no': 4, 'side': 'w', 'title': 'Move 4', 'text': 'The queen can be taken.'}
PG = lambda s: q(s, None, 'postgres')

TOK = q("select public.smm_invite_create('%s', '%s', '', 'anna_b', 'chesscom', 'Anna Peeters')" % (WS, LEAD), OWN)['token']
ok('_error' in q("select public.lc129_tick()", U1), 'members cannot run the clock')
ok(q("select public.lc129_arrive('bad token!', 'd')", None, 'anon').get('error') == 'bad_token', 'arrive needs a real token')
a = q("select public.lc129_arrive('%s', 'dev-1')" % TOK, None, 'anon')
ok(a.get('ok') and a['first'] and a['name'] == 'Anna' and a['username'] == 'anna_b' and len(a['messages']) == 1 and a['messages'][0]['kind'] == 'welcome'
   and a['messages'][0]['body'].startswith("Great, you made it. I'll have a look at your game with my AI"), 'arrival (anon): the welcome at once: ' + json.dumps(a)[:300])
a2 = q("select public.lc129_arrive('%s', 'dev-1')" % TOK, None, 'anon')
ok(a2.get('ok') and not a2['first'] and len(a2['messages']) == 1, 'arriving again: no second welcome')
ok(PG("select array_to_string(tags, ',') from public.smm_leads where id = '%s'" % LEAD) == 'dm_funnel,in_app,invited', 'the lead is tagged as a DM-funnel lead that is in the app')
ok(PG("select count(*) from public.smm_log where kind = 'invite' and detail like 'Opened the app through%%'") == 1, 'the Activity log says so')

# the card + the Trimbot draft
ok(q("select public.lc129_card('%s', '%s'::jsonb, 'x', null)" % (TOK, J({'fen': 'nope'})), None, 'anon').get('error') == 'card', 'a bad card is refused')
REV = 'Move 4: you played Qxf7+?. The queen can be taken.\nThe better move was d3 <b>'
ok(q("select public.lc129_card('%s', '%s'::jsonb, '%s', '%s'::jsonb)" % (TOK, J(CARD), REV.replace("'", "''"), J({'result': 'lost', 'site': 'chesscom', 'lost': True, 'opening': 'Italian'})), None, 'anon').get('ok'), 'the app sends the card and the draft (anon, with the token)')
ok(q("select public.lc129_tick()", None, 'postgres') == {'feedback': 0, 'pro': 0}, 'before 3 minutes: nothing yet')
PG("update public.lc126_invites set arrived_at = now() - interval '2 minutes 50 seconds' where token = '%s'" % TOK)
ok(q("select public.lc129_tick()", None, 'postgres')['feedback'] == 0, 'at 2:50: still nothing')
PG("update public.lc126_invites set arrived_at = now() - interval '3 minutes 1 second' where token = '%s'" % TOK)
ok(q("select public.lc129_tick()", None, 'postgres')['feedback'] == 1, 'at 3:01: the feedback is prepared')
fb = PG("select json_build_object('s', status, 'b', body, 'c', cta) from public.lc129_guest where token = '%s' and kind = 'feedback'" % TOK)
ok(fb['s'] == 'draft' and 'Here is the feedback on your last lost game, Anna.' in fb['b'] and 'The better move was d3 b' in fb['b'] and '<' not in fb['b'] and fb['c']['card']['from'] == 'h5' and fb['c']['href'] == '#fix-moment',
   'default mode = a draft for Kyenzo, with the review, the card and Find the better move: ' + fb['b'][:160])
ok(len(q("select public.lc129_thread('%s')" % TOK, None, 'anon')['messages']) == 1, 'a draft is not visible to the person')
ok(q("select public.lc129_tick()", None, 'postgres') == {'feedback': 0, 'pro': 0}, 'the follow-up waits while the feedback is a draft')
ad = q("select public.lc129_admin(30)", OWN)
ok(ad.get('ok') and ad['drafts'] == 1 and ad['threads'][0]['token'] == TOK and ad['threads'][0]['review'].startswith('Move 4'), 'the owner sees the draft in #dm-funnel')
ok('_error' in q("select public.lc129_admin(30)", U1), 'the admin view is admin only')
did = PG("select id from public.lc129_guest where token = '%s' and kind = 'feedback'" % TOK)
ok(q("select public.lc129_draft(%s, 'send', 'Edited feedback for Anna')" % did, OWN).get('to') == 'guest', 'Kyenzo sends it (edited)')
th = q("select public.lc129_thread('%s')" % TOK, None, 'anon')['messages']
ok([m['kind'] for m in th] == ['welcome', 'feedback'] and th[1]['body'] == 'Edited feedback for Anna' and th[1]['cta']['card']['to'] == 'f7', 'the person sees the feedback with the card')
ok(q("select public.lc129_tick()", None, 'postgres')['pro'] == 0, 'the follow-up counts from the real send (10 minutes)')
PG("update public.lc126_invites set feedback_at = now() - interval '11 minutes' where token = '%s'" % TOK)
ok(q("select public.lc129_tick()", None, 'postgres')['pro'] == 1, 'after 10 minutes: the Pro follow-up is prepared')
pro = PG("select json_build_object('s', status, 'b', body) from public.lc129_guest where token = '%s' and kind = 'pro'" % TOK)
ok(pro['s'] == 'draft' and 'free in the app' in pro['b'] and 'Send PRO' in pro['b'], 'the follow-up: free in the app, Pro, send PRO')
ok(q("select public.lc129_tick()", None, 'postgres') == {'feedback': 0, 'pro': 0}, 'nothing runs twice')

# auto mode
ok(q("select public.lc129_cfg_save('%s'::jsonb)" % J({'feedback_mode': 'auto', 'pro_mode': 'auto', 'feedback_delay_min': 3}), OWN).get('ok'), 'the owner switches to auto')
ok('_error' in q("select public.lc129_cfg_save('{}'::jsonb)", U1), 'settings are admin only')
ok(q("select public.lc129_cfg_save('%s'::jsonb)" % J({'welcome_body': ''}), OWN).get('error') == 'empty', 'an empty welcome is refused')
T2 = q("select public.smm_invite_create('%s', null, '', 'bob99', 'lichess', 'Bob')" % WS, OWN)['token']
q("select public.lc129_arrive('%s', 'd2')" % T2, None, 'anon'); q("select public.lc129_card('%s', '%s'::jsonb, 'Bob review', null)" % (T2, J(CARD)), None, 'anon')
PG("update public.lc126_invites set arrived_at = now() - interval '4 minutes' where token = '%s'" % T2)
q("select public.lc129_tick()", None, 'postgres')
th2 = q("select public.lc129_thread('%s')" % T2, None, 'anon')['messages']
ok([m['kind'] for m in th2] == ['welcome', 'feedback'] and 'Bob review' in th2[1]['body'], 'auto mode: the feedback is sent by itself at 3 minutes')
ok(q("select public.lc129_card('%s', '%s'::jsonb, 'late', null)" % (T2, J(CARD)), None, 'anon').get('error') == 'done', 'the card cannot change after the feedback went out')
T3 = q("select public.smm_invite_create('%s', null, '', 'carl', 'chesscom', 'Carl')" % WS, OWN)['token']
q("select public.lc129_arrive('%s', 'd3')" % T3, None, 'anon')
PG("update public.lc126_invites set arrived_at = now() - interval '10 minutes' where token = '%s'" % T3)
ok(q("select public.lc129_tick()", None, 'postgres')['feedback'] == 0, 'no card yet: the feedback waits for the review')
ok(q("select public.lc129_cfg_save('%s'::jsonb)" % J({'welcome_on': False}), OWN).get('ok'), 'the welcome can be switched off')
T4 = q("select public.smm_invite_create('%s', null, '', 'dora', 'chesscom', 'Dora')" % WS, OWN)['token']
ok(len(q("select public.lc129_arrive('%s', 'd4')" % T4, None, 'anon')['messages']) == 0, 'welcome off: no welcome')
q("select public.lc129_cfg_save('%s'::jsonb)" % J({'welcome_on': True}), OWN)

# trigger words (guest)
s1 = q("select public.lc129_say('%s', 'pro')" % TOK, None, 'anon')
last = s1['messages'][-1]
ok(s1.get('answered') and last['kind'] == 'trigger' and 'Pro opens every course level' in last['body'] and '• VIP: VIP membership' in last['body'] and '• PRO: Pro membership' in last['body'] and last['cta']['href'] == '#upgrades',
   'a guest sends "pro": the details, the link and the list of every product with its word')
ok(not q("select public.lc129_say('%s', 'PRO')" % TOK, None, 'anon').get('answered'), 'the same word again within 6 hours: no second answer (no loop)')
ok(q("select public.lc129_say('%s', 'Can I see the VIP please?')" % TOK, None, 'anon').get('answered'), 'a word in capitals inside a sentence: answered')
ok(not q("select public.lc129_say('%s', 'I am not a pro player, just curious')" % TOK, None, 'anon').get('answered'), 'the word in lower case inside a sentence: no answer')
ok(q("select public.lc129_say('%s', 'list')" % TOK, None, 'anon')['messages'][-1]['body'].startswith('Send one word'), 'LIST: the overview only')
ok(q("select public.lc129_say('%s', 'Vault!')" % TOK, None, 'anon').get('answered'), 'a word with punctuation: answered')
ok(not q("select public.lc129_say('%s', 'BOOK')" % TOK, None, 'anon').get('answered'), 'at most 4 trigger answers an hour per person')
ok(PG("select hits from public.lc129_triggers where word = 'PRO'") == 1, 'the word counts its hits')
q("update public.lc129_triggers set enabled = false where word = 'KIDS'", None, 'postgres')
ok('KIDS' not in PG("select public._lc129_list()"), 'a switched-off word is not in the list')
ok(q("select public.lc129_trigger_test('PRO please')", OWN).get('word') == 'PRO', 'the owner tests a text')
ok(q("select public.lc129_trigger_save('%s'::jsonb)" % J({'word': 'pro', 'title': 'x'}), OWN).get('error') == 'duplicate', 'a word exists once')
ok(q("select public.lc129_trigger_save('%s'::jsonb)" % J({'word': 'sparring', 'title': 'Sparring', 'body': 'Play me.', 'video_url': 'https://youtu.be/x', 'link_href': '#sparring'}), OWN).get('ok'), 'a new word (cleaned to SPARRING)')
ok(q("select public.lc129_trigger_save('%s'::jsonb)" % J({'word': 'abc', 'video_url': 'javascript:alert(1)'}), OWN).get('error') == 'video_url', 'only https videos')
ok('_error' in q("select public.lc129_trigger_save('%s'::jsonb)" % J({'word': 'abc'}), U1), 'words are admin only')
ok(q("select count(*) from public.lc129_guest", U1, 'anon') == '' or '_error' in q("select count(*) from public.lc129_guest", None, 'anon'), 'anon cannot read the guest table')

# trigger words (signed-in members in the coach chat) + claim
cl = q("select public.lc126_invite_claim('%s', '%s'::jsonb, null, 'Anna')" % (TOK, J(CARD)), U1)
ok(cl.get('ok') and cl['sent'] is False, 'claiming after the feedback: the hello card is not posted twice')
kinds = PG("select json_agg(kind order by id) from public.lc72_msgs where user_id = '%s'" % U1)
ok(kinds.count('import') >= 3 and kinds.count('auto') >= 4, 'the guest thread moved into the coach chat: ' + json.dumps(kinds))
ok(q("select public.lc129_say('%s', 'hello')" % TOK, None, 'anon').get('error') == 'claimed', 'after signing in the guest thread is closed (the coach chat takes over)')
PG("insert into public.lc72_msgs(user_id, from_owner, kind, body) values ('%s', false, 'chat', 'SPARRING')" % U2)
lastb = PG("select json_build_object('o', from_owner, 'k', kind, 'b', body) from public.lc72_msgs where user_id = '%s' order by id desc limit 1" % U2)
ok(lastb['o'] and lastb['k'] == 'auto' and lastb['b'].startswith('Play me.') and 'Video: https://youtu.be/x' in lastb['b'], 'a member writes SPARRING in the coach chat: answered with the video')
n0 = PG("select count(*) from public.lc72_msgs where user_id = '%s'" % U2)
PG("insert into public.lc72_msgs(user_id, from_owner, kind, body) values ('%s', true, 'chat', 'PRO')" % U2)
ok(PG("select count(*) from public.lc72_msgs where user_id = '%s'" % U2) == n0 + 1, 'Kyenzo\'s own "PRO" never triggers (no loop)')
PG("insert into public.lc72_msgs(user_id, from_owner, kind, body) values ('%s', false, 'import', 'PRO')" % U2)
ok(PG("select count(*) from public.lc72_msgs where user_id = '%s'" % U2) == n0 + 2, 'imported messages never trigger')
q("select public.lc129_cfg_save('%s'::jsonb)" % J({'triggers_on': False}), OWN)
PG("insert into public.lc72_msgs(user_id, from_owner, kind, body) values ('%s', false, 'chat', 'VIP')" % U3)
ok(PG("select count(*) from public.lc72_msgs where user_id = '%s'" % U3) == 1, 'trigger words switched off: no answer')
ok(q("select public.lc129_owner_say('%s', 'A human extra from Kyenzo')" % T2, OWN).get('ok') and q("select public.lc129_thread('%s')" % T2, None, 'anon')['messages'][-1]['kind'] == 'owner', 'Kyenzo adds his own message')
PG("insert into public.smm_leads(id, workspace_id, platform, handle, display_name, tags) values (gen_random_uuid(), '%s', 'tiktok', 'tt.fan', 'TT Fan', array['new_lead'])" % WS)
ok(PG("select array_to_string(tags, ',') from public.smm_leads where handle = 'tt.fan'") in ('TT,new_lead', 'new_lead,TT'), 'a new TikTok lead is tagged TT (source)')
print('lc129_sql: %d passed, %d failed' % (P, F))
raise SystemExit(1 if F else 0)
