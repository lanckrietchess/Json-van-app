#!/usr/bin/env python3
"""PostgreSQL test for sql/20261229140000_lc183_take_back_and_forget.sql (LC183, 9.130.0), on the real SQL chain of tests/lc136_sql.test.py.
A message taken back in Instagram: the words go away in the inbox, the log, the invite, the guest chat and the coach chat; an answer that was waiting is
set aside; the same id never brings the words back. A changed message gets the new words everywhere. The coach removes one message (editor; a stranger may
not). Somebody who wants to be forgotten: nothing about that person is left in the workspace, the numbers of messages stay, a new message starts a new lead.
Run: python3 tests/lc183_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc136_sql.test.py')).read()
g = {'__file__': os.path.join(ROOT, 'tests', 'lc136_sql.test.py'), '__name__': 'lc183'}
exec(compile(src[:src.index('# ---------- 1. the personal link ----------')].replace("DB = 'lc136'", "DB = 'lc183'"), 'lc136-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, PART, U1, U2, WS, WSP, LD, link, openl = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'PART', 'U1', 'U2', 'WS', 'WSP', 'LD', 'link', 'openl'])
apply('lc183', S('20261229140000_lc183_take_back_and_forget.sql')); apply('lc183 again', S('20261229140000_lc183_take_back_and_forget.sql'))
SECRET, LONG = 'my brother is in hospital so I play less', 'I lost to a very long and quite personal story ' + 'x' * 150
A = LD['ig']
def put(lead, mid, body, d='in'):
    PG("select public._smm_msg('%s'::uuid, '%s'::uuid, '%s', '%s', '%s', false, null)" % (WS, lead, d, body.replace("'", "''"), mid))
    PG("select public._smm_log('%s'::uuid, 'trigger', '%s'::uuid, 'DM: ' || left('%s', 120), '{}'::jsonb)" % (WS, lead, body.replace("'", "''")))
put(A, 'mid-1', SECRET); put(A, 'mid-2', LONG); put(A, 'mid-3', 'ok'); put(A, 'mid-4', 'I play the Colle')
tok = link('ig')['token']; openl(tok)
PG("update public.lc126_invites set claimed_uid = '%s', claimed_at = now(), claimed_email = 'u1@x.be' where token = '%s'" % (U1, tok))
PG("insert into public.lc72_msgs(user_id, from_owner, kind, body) values ('%s', false, 'import', 'Instagram · %s')" % (U1, SECRET))
PG("select public._smm_draft('%s'::uuid, '%s'::uuid, 'reply', 'Sorry to hear that. Take your time.', 'They wrote', null, null)" % (WS, A))
EVERY = """select (select count(*) from public.smm_messages where position('{0}' in body) > 0) + (select count(*) from public.smm_log where position('{0}' in detail) > 0)
 + (select count(*) from public.lc126_invites where position('{0}' in context::text) > 0) + (select count(*) from public.lc129_guest where position('{0}' in body) > 0)
 + (select count(*) from public.lc72_msgs where position('{0}' in body) > 0)"""
left = lambda s: int(PG(EVERY.format(s.replace("'", "''"))))
lead = lambda who=OWN, l=A, ws=WS: q("select public.smm_lead_get('%s', '%s')" % (ws, l), who)
msgs = lambda: {m['id']: m for m in lead()['messages']}
ID = lambda mid: int(PG("select id from public.smm_messages where ext_id = '%s'" % mid))
unsend = lambda mid, ws=WS: PG("select public._smm_unsend('%s'::uuid, '%s')::text" % (ws, mid))

ok(left(SECRET) >= 4, 'before: the words stand in the inbox, the log, the guest chat and the coach chat (%d places)' % left(SECRET))
ok(not unsend('mid-1', WSP) and left(SECRET) >= 4, 'another workspace cannot take it back')
ok(str(unsend('mid-1')) == A and left(SECRET) == 0, 'taken back: the words are gone everywhere')
m = msgs()[ID('mid-1')]; ok(m.get('unsent') is True and m['body'] == '' and m['dir'] == 'in', 'the chat knows that they took it back, without the words')
ok(PG("select count(*) from public.smm_drafts where lead_id = '%s' and status = 'pending' and kind = 'reply'" % A) == 0, 'the answer that was waiting is set aside')
put(A, 'mid-1', SECRET); ok(left(SECRET) == 1 and msgs()[ID('mid-1')]['body'] == '', 'a sync with the same id never brings the words back (only its own log line)')
PG("update public.smm_log set detail = 'x' where position('%s' in detail) > 0" % SECRET)
ok(not unsend('mid-1') and not unsend('nothing') and not unsend(''), 'a second time, an unknown or an empty id: nothing happens')
ok(str(unsend('mid-2')) == A and left(LONG[:100]) == 0, 'a long message: its first words in the log are gone too')
n0 = PG("select count(*) from public.smm_log where detail like '%taken back%'"); unsend('mid-3')
ok(PG("select count(*) from public.smm_log where lead_id = '%s' and detail = 'DM: ok'" % A) == 0 and left('I play the Colle') >= 3, 'a very short message touches only its own line, the other messages stay')

PG("select public._smm_msg_edit('%s'::uuid, 'mid-4', 'I play the Vienna')" % WS)
m = msgs()[ID('mid-4')]; ok(m['body'] == 'I play the Vienna' and m.get('edited') is True and left('I play the Colle') == 0 and left('I play the Vienna') >= 3, 'a changed message has the new words, everywhere')
PG("select public._smm_msg_edit('%s'::uuid, 'mid-1', 'back again')" % WS); ok(msgs()[ID('mid-1')]['body'] == '', 'a message that was taken back stays empty')

rm = lambda i, who=OWN, ws=WS: q("select public.smm_message_remove('%s', %d)" % (ws, i), who)
ok(rm(ID('mid-4'), U1).get('error') == 'not_allowed' and rm(ID('mid-4'), PART).get('error') == 'not_allowed', 'a member and another coach may not remove it')
ok(rm(ID('mid-4'), PART, WSP).get('error') == 'not_found', 'a coach cannot reach it through his own workspace')
r = rm(ID('mid-4')); m = msgs()[ID('mid-4')]; ok(r.get('ok') and m.get('removed') is True and m['body'] == '' and left('I play the Vienna') == 0, 'Kyenzo removes one message: gone in the app, the row stays')
ok(rm(ID('mid-4')).get('ok') and rm(999999).get('error') == 'not_found', 'twice is fine, an unknown one is refused')

fg = lambda who=OWN, c='true', l=A, ws=WS: q("select public.smm_lead_forget('%s', '%s', %s)" % (ws, l, c), who)
PG("update public.smm_leads set notes = 'plays from Ghent', tags = '{vip}', elo = 1200, app_email = 'anna@x.be', struggle_summary = 'blunders' where id = '%s'" % A)
PG("insert into public.smm_interactions(workspace_id, lead_id, platform, kind, ext_key, body, post_id, post_caption, permalink, source) values ('%s', '%s', 'instagram', 'comment', 'c-9', 'love this', 'p1', '', 'https://ig/x', 'api')" % (WS, A))
ok(fg(c='false').get('error') == 'confirm' and fg(U1).get('error') == 'not_allowed' and fg(PART).get('error') == 'not_allowed' and fg(PART, ws=WSP).get('error') == 'not_found', 'forgetting asks for a yes, and only the coach of this workspace may do it')
n = PG("select count(*) from public.smm_messages where lead_id = '%s'" % A); r = fg()
ok(r.get('ok') and r['messages'] == n, 'done: %s messages emptied' % r.get('messages'))
row = json.loads(PG("select row_to_json(l)::text from public.smm_leads l where id = '%s'" % A) if isinstance(PG("select '1'"), str) else json.dumps(PG("select row_to_json(l) from public.smm_leads l where id = '%s'" % A)))
ok(row['handle'].startswith('removed-') and row['display_name'] == '' and row['notes'] == '' and row['tags'] == [] and row['elo'] is None and row['app_email'] is None and row['struggle_summary'] is None and row['queue_state'] == 'trashed', 'the lead holds nothing about the person any more')
whole = sum(int(PG("select count(*) from public.%s t where t::text ilike '%%%s%%'" % (t, w))) for t in ('smm_leads', 'smm_messages', 'smm_log', 'smm_drafts', 'smm_interactions', 'lc126_invites', 'lc129_guest') for w in ('anna_ig', 'Peeters', 'Ghent', 'love this', 'anna_b'))
ok(whole == 0, 'name, username, notes, comment: not one of them is left in any table (%d)' % whole)
ok(PG("select count(*) from public.smm_messages where lead_id = '%s'" % A) == n, 'the number of messages stays, so last week\'s numbers do not change')
nid = PG("select public._smm_touch_lead('%s'::uuid, 'instagram', 'x-ig', 'anna_ig', 'inbound_dm', '', '')::text" % WS); ok(str(nid) != A, 'a new message from the same person starts a new, empty lead')
free = lambda role, names: int(PG("select count(*) from pg_proc p where p.proname in (%s) and has_function_privilege('%s', p.oid, 'execute')" % (', '.join("'%s'" % x for x in names), role)))
inner = ['_smm_same_words', '_smm_unsend', '_smm_msg_edit']
ok(free('anon', inner + ['smm_message_remove', 'smm_lead_forget', 'smm_lead_get']) == 0 and free('authenticated', inner) == 0 and free('authenticated', ['smm_message_remove', 'smm_lead_forget', 'smm_lead_get']) == 3, 'visitors can call none of it, members only the two buttons')
print('lc183_sql: %d passed, %d failed' % (g['g']['P'], g['g']['F']))
raise SystemExit(1 if g['g']['F'] else 0)
