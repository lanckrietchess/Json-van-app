#!/usr/bin/env python3
"""PostgreSQL test for sql/20270101100000_lc187_free_lessons.sql and 20270101110000_lc187_wipe.sql (LC187, 9.134.0), on the real chain of tests/lc185_sql.test.py.
A lesson: opened with and without a personal code (his name, never a stranger's), one row per device and lesson, how far, the result (cut and cleaned), the name;
test devices leave nothing. The result becomes one line in the chat of the app. The link for a lead with its own code, for editors only; the texts need {link}.
What they say picks the lesson (EN / NL), "I don't know" keeps the free review; the switch brings the old answer back. After a lesson without a name: a draft for
Kyenzo and a message on his phone, by day, once. Day 1 / 3 / 7 / 14 after the review: in the app and as a draft for a chat of Instagram; not for a buyer, not
after a no, not in a conversation, never two in a row. Several people at once ring once. His own mistakes from the day he passed 2100 are hidden, the older ones
and his good moves stay. "Delete my account" takes the lessons along.
Run: python3 tests/lc187_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc185_sql.test.py')).read()
g = {'__file__': os.path.join(ROOT, 'tests', 'lc185_sql.test.py'), '__name__': 'lc187'}
exec(compile(src[:src.index('# ================= 1. a username in their own words')].replace("DB = 'lc185'", "DB = 'lc187'").replace("'__name__': 'lc185'", "'__name__': 'lc187'"), 'lc185-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, PART, U1, U2, WS, WSP, lead, thread, drafts = (g.get(k) for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'PART', 'U1', 'U2', 'WS', 'WSP', 'lead', 'thread', 'drafts'])
s = lambda t: t.replace("'", "''")
for f in ('20261231110000_lc186_link_first.sql', '20261224700000_lc166_push.sql'): apply(f[15:20], S(f))
apply('puzzles', "create table if not exists public.master_puzzles (id text primary key, kind text, end_time timestamptz, hidden boolean not null default false); insert into public.master_puzzles values ('old', 'blunder', '2025-03-01', false), ('new', 'blunder', '2026-10-01', false), ('good', 'great', '2026-10-01', false);")
apply('lc187', S('20270101100000_lc187_free_lessons.sql')); apply('lc187 again', S('20270101100000_lc187_free_lessons.sql'))
apply('wipe', S('20270101110000_lc187_wipe.sql'))
N = [0]
def lead(handle, name, plat='instagram', source='dm_sync'):
    N[0] += 1; i = '99999999-0000-0000-0000-0000000000%02d' % N[0]
    PG("insert into public.smm_leads(id, workspace_id, platform, handle, ext_user_id, display_name, source) values ('%s', '%s', '%s', '%s', 'x-%s', '%s', '%s')" % (i, WS, plat, handle, handle, name, source)); return i
def thread(l, rows):
    PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, at, origin, sent_by) values " + ', '.join("('%s', '%s', '%s', '%s', now() - interval '%d minutes', 'api', %s)" % (WS, l, d, s(b), m, "'instagram'" if d == 'out' else 'null') for d, b, m in rows)); PG("select public._smm_rebuild('%s')" % l)
pend = lambda l: PG("select coalesce(json_agg(json_build_object('kind', kind, 'body', body, 'reason', reason) order by created_at), '[]') from public.smm_drafts where lead_id = '%s' and status = 'pending'" % l)
D1, D2, D3 = 'd-aaaaaaaaaaaaaaaa1', 'd-bbbbbbbbbbbbbbbb2', 'd-cccccccccccccccc3'
def run(f):
    r = PG('select public.%s()' % f); assert isinstance(r, dict) and '_error' not in r, f + ': ' + str(r); return r
opn = lambda k, t, d, src='': PG("select public.lc187_open('%s', '%s', '%s', '%s')" % (k, t, d, src))

# ================= 1. a lesson =================
r = opn('think', '', D1, 'tt'); run1 = r['run']
ok(r['ok'] and run1 and r['name'] == '' and not r['token'], 'the general link opens a lesson without a name ' + str(r))
ok(opn('think', '', D1)['run'] == run1 and opn('plans', '', D1)['run'] != run1, 'the same lesson on the same device goes on, another lesson is a new row')
ok(opn('nope', '', D1)['error'] == 'bad_kind' and opn('think', '', 'x')['error'] == 'bad_device', 'an unknown lesson or device is refused')
PG("insert into public.lc94_excluded values ('d-ownerownerowner1')")
ok(opn('think', '', 'd-ownerownerowner1') == {'ok': True, 'run': None, 'token': None, 'name': '', 'u': '', 'site': '', 'platform': ''} and PG("select count(*) from public.lc187_runs where device = 'd-ownerownerowner1'") == 0, 'a test device can do the lesson and leaves nothing')
A = lead('priya_ig', 'Priya Sharma')
L = q("select public.smm_learn_link('%s', '%s', 'think')" % (WS, A), OWN) if callable(q) else PG("select public.smm_learn_link('%s', '%s', 'think')" % (WS, A))
ok(L['ok'] and '/learn/think/' in L['url'] and L['url'] in L['message'] and L['message'].startswith('Most games are lost'), 'the link for a person, with the message ' + str(L))
TA = L['url'].split('/')[-1]
ok(PG("select lead_id::text from public.lc126_invites where token = '%s'" % TA) == A and q("select public.smm_learn_link('%s', '%s', 'plans')" % (WS, A), OWN)['url'].endswith('/plans/' + TA), 'it is the code of their personal app link, the same for every lesson')
ok(q("select public.smm_learn_link('%s', '%s', 'think')" % (WS, A), U1)['error'] == 'not_allowed', 'only for who may edit the workspace')
r = opn('think', TA, D2); runA = r['run']
ok(r['name'] == 'Priya' and r['token'] == TA and r['platform'] == 'instagram' and PG("select opened_at is not null from public.lc126_invites where token = '%s'" % TA), 'opened with the code: her first name, and her link counts as opened ' + str(r))
PG("insert into public.lc126_invites (token, kind, name, opened_device) values ('gen_eral_0001', 'general', 'Somebody', '%s')" % D3)
ok(opn('think', 'gen_eral_0001', D2)['token'] is None, 'the code of somebody else\'s session gives nothing')
PG("select public.lc187_step('%s', '%s', 6, 12)" % (runA, D2)); PG("select public.lc187_step('%s', '%s', 3, 12)" % (runA, D2)); PG("select public.lc187_step('%s', '%s', 11, 12)" % (runA, D1))
ok(PG("select step || '/' || steps from public.lc187_runs where id = '%s'" % runA) == '6/12', 'how far she came: never back, never from another device')
r = PG("select public.lc187_done('%s', '%s', 'think', '%s', '%s')" % (runA, D2, TA, s(json.dumps({'before': 'You played Nxf7', 'after': '<b>3 of 3</b>, first try' + 'x' * 90, 'secs': 290, 'evil': 'x'}))))
v = PG("select result from public.lc187_runs where id = '%s'" % runA)
ok(r['ok'] and set(v) == {'before', 'after', 'secs'} and len(v['after']) == 60 and '<' not in v['after'] and v['secs'] == 290, 'the result is cut and cleaned ' + str(v))
ok(PG("select 'lesson_done' = any(tags) from public.smm_leads where id = '%s'" % A) and PG("select count(*) from public.smm_log l where lead_id = '%s' and to_jsonb(l)::text like '%%Finished the free lesson%%'" % A) == 1, 'he sees it in the chat list and the log')
ok(PG("select public.lc187_done('%s', '%s', 'think', '%s', '{}')" % (runA, D2, TA)).get('again') is True, 'a second time changes nothing')

# ================= 2. his turn: draft and phone =================
SUB = lambda o, d, tok='null', uid='null': PG("insert into public.lc166_subs (endpoint, p256dh, auth, device, token, uid, owner, last_msg_at) values ('https://push.example/%s-%s', '%s', '%s', '%s', %s, %s, %s, now() - interval '2 hours')" % (d, 'o' if o else 'p', 'k' * 87, 'a' * 22, d, tok, uid, 'true' if o else 'false'))
SUB(True, 'd-kyenzophone00001')
PG("create or replace function public._lc187_awake() returns boolean language sql stable as 'select true'")
run("lc187_tick"); ok(pend(A) == [], 'nothing yet: she may be typing her name')
PG("update public.lc187_runs set finished_at = now() - interval '11 minutes' where id = '%s'" % runA); PG("update public.lc187_runs set result = result || '{\"after\": \"3 of 3, first try\"}' where id = '%s'" % runA)
PG("create or replace function public._lc187_awake() returns boolean language sql stable as 'select false'"); run("lc187_tick")
ok(pend(A) == [] and PG("select count(*) from public.lc187_notes") == 0, 'not at night')
PG("create or replace function public._lc187_awake() returns boolean language sql stable as 'select true'"); run("lc187_tick"); run("lc187_tick")
p = pend(A)
ok(len(p) == 1 and '3 of 3, first try' in p[0]['body'] and 'inv=' + TA in p[0]['body'] and 'Think before you move' in p[0]['reason'], 'after ten minutes without a name: his next message is ready, with her own link ' + str(p))
m = PG("select json_agg(row_to_json(x)) from public._lc187_msgs(20) x")
PG("update public.lc187_notes set at = now() - interval '1 minute'"); m = PG("select json_agg(row_to_json(x)) from public._lc187_msgs(20) x")
ok(m and len(m) == 1 and m[0]['title'] == 'Priya finished your lesson' and 'Your next message is ready' in m[0]['body'] and m[0]['url'].endswith('#smm') and m[0]['owner'], 'and it rings on his phone ' + str(m))
PG("insert into public.lc129_guest (token, from_owner, kind, status, body, created_at) values ('%s', false, 'chat', 'sent', 'hi, one question', now() - interval '40 seconds'), ('gen_eral_0001', false, 'chat', 'sent', 'hello', now() - interval '50 seconds')" % TA)
m = PG("select json_agg(row_to_json(x)) from public._lc187_msgs(20) x")
ok(m[0]['title'] == '2 people wrote to you' and 'Priya' in m[0]['body'] and 'Somebody' in m[0]['body'], 'two people at once ring once, with both names ' + str(m))
SUB(False, D2, "'" + TA + "'"); PG("select public._lc129_deliver('%s', 'owner', 'Sure, ask me', null, 'sent')" % TA); PG("update public.lc129_guest set created_at = now() - interval '4 minutes' where token = '%s' and not from_owner; update public.lc129_guest set created_at = now() - interval '1 minute' where token = '%s' and from_owner" % (TA, TA))
m = [x for x in PG("select json_agg(row_to_json(x)) from public._lc187_msgs(20) x") if not x['owner']]
ok(len(m) == 1 and m[0]['body'] == 'Sure, ask me' and m[0]['title'] == '', 'and she hears it when he answers ' + str(m))
B = lead('tom_ig', 'Tom'); TB = q("select public.smm_learn_link('%s', '%s', 'plans')" % (WS, B), OWN)['url'].split('/')[-1]; rb = opn('plans', TB, 'd-tomtomtomtom0001')['run']
PG("select public.lc187_step('%s', 'd-tomtomtomtom0001', 4, 13)" % rb); PG("update public.lc187_runs set last_at = now() - interval '23 hours', opened_at = now() - interval '23 hours' where id = '%s'" % rb); run("lc187_tick"); run("lc187_tick")
p = pend(B); ok(len(p) == 1 and p[0]['body'].rstrip().endswith('/learn/plans/' + TB) and 'halfway' in p[0]['reason'], 'stopped halfway: one line with the same link, once ' + str(p))

# ================= 3. the name, and the app =================
ok(PG("select public.lc187_name('%s', '%s', 'think', '%s', 'pri ya', 'chesscom')" % (runA, D2, TA))['error'] == 'bad_username', 'a sentence is no username')
PG("select public.lc187_name('%s', '%s', 'think', '%s', 'priya_chess', 'lichess')" % (runA, D2, TA))
ok(PG("select username || '|' || site from public.lc126_invites where token = '%s'" % TA) == 'priya_chess|lichess' and PG("select chess_name || '|' || chess_site from public.smm_leads where id = '%s'" % A) == 'priya_chess|lichess', 'her name is known in her link and in his list')
r1 = PG("select public.lc187_done('%s', '%s', 'think', '', '{\"after\": \"2 of 3\"}')" % (run1, D1)); T1 = PG("select public.lc136_session('%s', 'learn-think', '', '', '', null)" % D1)['token']
r = PG("select public.lc187_attach('%s', '%s')" % (D1, T1)); r2 = PG("select public.lc187_attach('%s', '%s')" % (D1, T1))
b = PG("select json_agg(json_build_object('k', kind, 'b', body, 'c', cta)) from public.lc129_guest where token = '%s' and cta ? 'lesson'" % T1)
ok(r['lines'] == 1 and r2['lines'] == 0 and len(b) == 1 and 'Think before you move' in b[0]['b'] and '2 of 3' in b[0]['b'], 'the result of the lesson is the first line of the chat in the app, once ' + str(b))
ok(PG("select count(*) from public.lc187_runs where token = '%s'" % T1) == 2 and PG("select public.lc187_attach('%s', '%s')" % (D3, T1))['error'] == 'unknown', 'the lessons of this device belong to this chat now, not to another phone')

# ================= 4. what they say picks the lesson =================
says = [('I keep hanging pieces', 'think'), ('I always blunder in time trouble', 'think'), ('my openings honestly', 'openings'), ('I don\'t know any theory', 'openings'), ('i get out of the opening fine but then i have no plan', 'openings'), ('I have no plan in the middlegame', 'plans'),
  ('don\'t know what to do when nothing happens', 'plans'), ('endgames!', 'endgames'), ('I can\'t convert winning positions', 'endgames'), ('eindspel', 'endgames'), ('ik geef altijd stukken weg', 'think'), ('i play too fast', 'think'), ('no idea why I keep losing', 'review'), ('calculation', 'think'),
  ('openingen', 'openings'), ('tactics', 'think'), ('I dont know', ''), ('no idea', ''), ('geen idee', ''), ('not much time to play', 'time'), ('Limited time', 'time'), ('Time', 'time'), ('Time and focus', 'time'), ('Not enough time to learn', 'time'), ('Work and the university', 'time'), ('cause I don\'t play that much', 'time'), ('getting lazy to be honest', 'time'), ('inconsistency', 'time'), ('time trouble', 'think'), ('easily tilted and no knowledge of openings', 'openings'), ('', ''), ('im 1200', ''), ('Missing moves', 'think'), ('strategy', 'plans')]
bad = [(t, PG("select public._lc187_kind('%s')" % s(t)), k) for t, k in says if PG("select public._lc187_kind('%s')" % s(t)) != k]
ok(not bad, '%d answers to "what holds you back?" go to the right lesson, "I don\'t know" to none %s' % (len(says), bad))
# ================= the first message, and a message he sent himself =================
PG("update public.smm_openers set a_text = 'Hey, thanks for the follow. How is your chess going?', b_text = '', b_on = false where workspace_id = '%s' and trigger = 'follow'" % WS); PG("update public.smm_openers set a_text = 'My own words?' where workspace_id = '%s' and trigger = 'like'" % WS)
XQ = lead('queue_one', 'Queue One'); PG("update public.smm_leads set queue_state = 'open', queue_opener = 'hey, thanks for the like. How is your chess going?' where id = '%s'" % XQ)
apply('lc187 a third time', S('20270101100000_lc187_free_lessons.sql'))
o = PG("select json_agg(json_build_object('t', trigger, 'a', a_text, 'b', b_text, 'on', b_on) order by trigger) from public.smm_openers where workspace_id = '%s' and trigger in ('follow', 'like')" % WS) or []
ok([x for x in o if x['t'] == 'follow'] == [{'t': 'follow', 'a': 'Hey, thanks for the follow. What Elo are you right now?', 'b': 'Hey, thanks for the follow. Just enjoying the content, or do you want to get better?', 'on': True}] and [x['a'] for x in o if x['t'] == 'like'] in ([], ['My own words?']), 'the first message asks the easy question, the second one is the test, his own words stay ' + str(o))
ok(PG("select queue_opener from public.smm_leads where id = '%s'" % XQ) == 'hey, thanks for the like. What Elo are you right now?', 'the people in the queue too')
sent = lambda l: PG("select coalesce(string_agg(kind || ':' || status, ',' order by created_at), '') from public.smm_drafts where lead_id = '%s'" % l)
D9 = lead('draft_nine', 'Nina'); LONG = 'Hey! Big New Year sale to start the year strong. Your first month of Pro: 9.99 instead of 39. https://lanckrietchess.com/newyear Only until 10 January.'
PG("insert into public.smm_drafts (workspace_id, lead_id, kind, body, created_at) values ('%s', '%s', 'bulk', '%s', now() - interval '1 hour'), ('%s', '%s', 'opener', 'Hey, thanks for the like! What Elo are you right now?', now() - interval '1 hour')" % (WS, D9, LONG, WS, D9))
thread(D9, [('out', 'Something else entirely, not one of the two', 50)]); a = sent(D9); thread(D9, [('out', 'Hey Nina! ' + LONG[5:].replace('9.99', '9,99'), 40)]); b = sent(D9); thread(D9, [('out', 'yo nina thanks for the like, what elo are you right now', 30)])
ok(a == 'bulk:pending,opener:pending' and b in ('bulk:sent,opener:pending', 'opener:pending,bulk:sent') and 'pending' not in sent(D9), 'a message he sent in Instagram himself closes its draft, another message does not: %s / %s / %s' % (a, b, sent(D9)))
D8 = lead('draft_eight', 'Otto'); thread(D8, [('out', LONG, 60 * 24 * 3)]); PG("insert into public.smm_drafts (workspace_id, lead_id, kind, body) values ('%s', '%s', 'bulk', '%s')" % (WS, D8, LONG)); apply('lc187 once more', S('20270101100000_lc187_free_lessons.sql'))
ok(sent(D8) == 'bulk:pending', 'the same words of three days ago do not close a draft of today')
def talk(h, struggle, tried='mostly puzzles'):
    l = lead(h, h.title()); thread(l, [('out', 'Hey, how is your chess going?', 300), ('in', 'okay', 290), ('out', 'What is holding you back from gaining +200 Elo?', 280), ('in', struggle, 270), ('out', 'And what have you already tried to fix that?', 260), ('in', tried, 250)]); PG("select public._smm_open_drafts('%s', 200)" % WS); return l
C = talk('ana', 'I never know what to do after the opening, no plan'); p = pend(C)
ok(len(p) == 1 and 'sacrifice your queen' in p[0]['body'] and '/learn/' in p[0]['body'] and 'free lesson' in p[0]['reason'] and 'app.html' not in p[0]['body'], 'his answer about puzzles, and the lesson on what she named herself ' + str(p))
E = talk('ben', 'no idea honestly'); p = pend(E)
ok(len(p) == 1 and '/learn/' not in p[0]['body'] and 'inv=' in p[0]['body'], '"no idea" goes straight to the free review ' + str(p))
q("select public.smm_script_save('%s', '%s')" % (WS, s(json.dumps({'on': True, 'ask_on': False, 'lesson_on': False}))), OWN); F = talk('cat', 'endgames'); p = pend(F)
ok('/learn/' not in p[0]['body'] and 'inv=' in p[0]['body'], 'switched off: the answer of before ' + str(p[0]['reason']))
q("select public.smm_script_save('%s', '%s')" % (WS, s(json.dumps({'on': True, 'ask_on': True, 'lesson_on': True}))), OWN); G = talk('dan', 'no idea honestly'); p = pend(G)
ok('Lichess username?' in p[0]['body'], '"I ask their name first" still works when no lesson fits')
r = q("select public.smm_script_save('%s', '%s')" % (WS, s(json.dumps({'lesson_nudge': 'come back'}))), OWN); ok(r['error'] == 'needs_link', 'a text that needs a link is not saved without one')
r = q("select public.smm_learn_msgs_save('%s', '%s')" % (WS, s(json.dumps({'think': 'no link here'}))), OWN); r2 = q("select public.smm_learn_msgs_save('%s', '%s')" % (WS, s(json.dumps({'think': 'Try this: {link}', 'plans': ''}))), OWN)
ok(r['error'] == 'no_link' and r2['msgs']['think'] == 'Try this: {link}' and r2['msgs']['plans'].startswith('When nothing happens'), 'his own text for a lesson; empty = the text of the app')

# ================= 5. day 1, 3, 7, 14 =================
def rev(tok, hrs, extra=''): PG("update public.lc126_invites set card_at = now() - interval '%d hours', card = '{\"fen\": \"8/8/8/8/8/8/8/8 w - - 0 1\", \"from\": \"e2\"}', weak = 'you miss checks, captures and tactics, theirs and yours'%s where token = '%s'" % (hrs, extra, tok))
gm = lambda t: PG("select coalesce(json_agg(json_build_object('k', kind, 'b', body, 'c', cta) order by id), '[]') from public.lc129_guest where token = '%s' and from_owner and kind = 'schedule'" % t)
H = lead('hana_ig', 'Hana Kim'); TH = q("select public.smm_learn_link('%s', '%s', 'think')" % (WS, H), OWN)['url'].split('/')[-1]; thread(H, [('out', 'Hey', 6000), ('in', 'hey', 5900)])
rev(TH, 10); run("lc187_follow_tick"); ok(gm(TH) == [], 'not on the same day')
rev(TH, 25); run("lc187_follow_tick"); run("lc187_follow_tick"); a = gm(TH); p = pend(H)
ok(len(a) == 1 and a[0]['c']['href'] == '#fix-moment' and a[0]['c']['card']['from'] == 'e2' and a[0]['b'].startswith('Hey Hana, this is the position'), 'day 1: the position from their own game, once ' + str(a)[:160])
ok(len(p) == 1 and p[0]['kind'] == 'follow_up' and 'inv=' + TH in p[0]['body'] and p[0]['reason'] == 'Day 1 after their review', 'and the same day a draft for the chat on Instagram ' + str(p))
PG("update public.lc187_follow set at = now() - interval '3 days'; update public.smm_drafts set status = 'discarded' where lead_id = '%s'" % H); rev(TH, 80); run("lc187_follow_tick"); a = gm(TH)
ok(len(a) == 2 and '630 Elo' in a[1]['b'] and a[1]['c']['href'] == '#system', 'day 3: the result of his best friend')
PG("update public.lc187_follow set at = now() - interval '5 days'; update public.smm_drafts set status = 'discarded' where lead_id = '%s'" % H); rev(TH, 170); run("lc187_follow_tick"); a = gm(TH); p = pend(H)
ok(len(a) == 3 and '/learn/think/' + TH in a[2]['c']['href'] and '/learn/think/' + TH in p[0]['body'], 'day 7: the lesson for what costs them the most ' + str(p))
PG("update public.lc187_follow set at = now() - interval '9 days'"); rev(TH, 340); run("lc187_follow_tick"); PG("update public.lc187_follow set at = now() - interval '9 days'"); run("lc187_follow_tick"); a = gm(TH)
ok(len(a) == 4 and 'last message' in a[3]['b'], 'day 14: the last one, and then it stops')
I = lead('late_ig', 'Late'); TI = q("select public.smm_learn_link('%s', '%s', 'think')" % (WS, I), OWN)['url'].split('/')[-1]; rev(TI, 400); run("lc187_follow_tick"); run("lc187_follow_tick")
ok(len(gm(TI)) == 1, 'somebody who was there before gets one, not four in a row')
def person(h, tok=None):
    l = lead(h, h.title()); t = q("select public.smm_learn_link('%s', '%s', 'think')" % (WS, l), OWN)['url'].split('/')[-1]; rev(t, 26); return l, t
J, TJ = person('jan_ig'); PG("insert into public.lc129_guest (token, from_owner, kind, status, body, created_at) values ('%s', false, 'chat', 'sent', 'no thanks, not interested', now() - interval '1 day')" % TJ)
K, TK = person('kim_ig'); PG("insert into public.lc129_guest (token, from_owner, kind, status, body, created_at) values ('%s', false, 'chat', 'sent', 'can you explain move 12?', now() - interval '2 hours')" % TK)
M, TM = person('max_ig'); PG("update public.lc126_invites set opened_device = 'd-paidpaidpaid0001' where token = '%s'; insert into public.lc94_funnel (aid, step) values ('d-paidpaidpaid0001', 'paid')" % TM)
O, TO = person('opt_ig'); PG("update public.smm_leads set tags = array['opt_out'] where id = '%s'" % O)
run("lc187_follow_tick")
ok(gm(TJ) == [] and gm(TK) == [] and gm(TM) == [] and PG("select count(*) from public.lc187_follow where token = '%s'" % TM) == 4 and PG("select count(*) from public.lc187_follow where token = '%s'" % TK) == 0, 'nothing after a no, nothing for a buyer, and in a conversation it waits')
ok(pend(O) == [], 'who asked to stop gets no draft')
PG("update public.lc126_invites set plan_open_at = now() - interval '40 minutes' where token in ('%s', '%s')" % (TK, TM)); run("lc187_tick")
ok(PG("select count(*) from public.lc187_notes where k = 'road' and at > now() - interval '1 hour'") == 1 and PG("select token from public.lc187_notes where k = 'road' and at > now() - interval '1 hour'") == TK, 'who saw the schedule and bought nothing rings once, a buyer does not ' + str(PG("select json_agg(row_to_json(nn)) from public.lc187_notes nn where k = 'road'")) + TK)
r = q("select public.lc187_cfg_save('%s')" % s(json.dumps({'on': False, 'a1': 'Hi'})), OWN); ok(r['cfg']['on'] is False and r['cfg']['a1'] == 'Hi' and r['cfg']['a2'].startswith('My best friend') and run("lc187_follow_tick") == {'off': True}, 'his own words, and one switch for all of it')
r = q("select public.lc187_stats(30)", OWN); t = r['kinds']['think']
ok(r['ws'] == WS and r['msgs'].get('think') == 'Try this: {link}', 'the page gets his own texts and the workspace to save them in ' + str(r.get('msgs')))
ok(r['ok'] and t['finished'] >= 2 and t['opened'] >= t['started'] and r['push'] == 1 and len(r['last']) >= 3 and any(x['who'] == 'Priya' and x['named'] for x in r['last']) and r['follow'][0]['n'] == 1, 'the numbers per lesson and per message ' + str(t) + str(r['follow'])[:120])
try: bad = q("select public.lc187_stats(30)", U1); bad = bad.get('ok')
except Exception as e: bad = None
ok(not bad, 'only for the owner')

# ================= 6. his own mistakes, and "Delete my account" =================
ok(PG("select string_agg(id || ':' || hidden, ',' order by id) from public.master_puzzles") == 'good:false,new:true,old:false', 'his mistakes above 2100 are hidden, the older ones and his good moves stay')
PG("insert into public.master_puzzles values ('n2', 'missed', '2026-11-11', false), ('n3', 'brilliant', '2026-11-11', false), ('n4', 'mistake', '2024-01-01', false)")
ok(PG("select string_agg(id || ':' || hidden, ',' order by id) from public.master_puzzles where id like 'n_'") == 'n2:true,n3:false,n4:false', 'and so are the ones that come in every Monday')
r = PG("select public._lc164_wipe(null, '', '%s')" % D1)
ok(PG("select count(*) from public.lc187_runs where device = '%s'" % D1) == 0 and PG("select count(*) from public.lc187_runs where device = '%s'" % D2) >= 1, '"Delete my account" takes the lessons of that person along, not those of another ' + str(r))
anon = PG("select string_agg(p.proname, ',' order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and (p.proname like '%lc187%' or p.proname like 'smm_learn%') and has_function_privilege('anon', p.oid, 'execute')")
ok(anon == 'lc187_attach,lc187_done,lc187_name,lc187_open,lc187_step', 'without an account only the five functions of a lesson can be called: ' + str(anon))
R = g
while 'P' not in R or 'F' not in R: R = R['g']
print('lc187_sql: %d passed, %d failed' % (R['P'], R['F']))
raise SystemExit(1 if R['F'] else 0)
