#!/usr/bin/env python3
"""PostgreSQL test for sql/20261210200000_lc134_outbound_queue.sql (LC134, 9.98.0), on the real Social Media Manager SQL chain
(lc122 ... lc122e, lc126, lc129, lc132, lc133; the set-up of tests/lc132_sql.test.py).
One interaction per person and source (a second import or sync never doubles); comment before follow before like; the opener per source
(follow, like, a comment quoted and answered: a question, praise, a rating); private / cannot-get-a-DM accounts out of the open queue
unless they commented in the last 7 days; people already in a DM never in the queue, and out as soon as a message comes; the counts per
channel and kind; Sent = the opener as our message (manual), step 1, Fase 1, today's count; Trash for good (also after a new import),
Clear this list (confirm), Restore; the import with its numbers; a Facebook follower known by name only; the backfill of old follow /
like leads; members and anon cannot call the internal functions.
Run: python3 tests/lc134_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc132_sql.test.py')).read()
setup = src[:src.index('# ---------- style and default openers ----------')].replace("DB = 'lc132'", "DB = 'lc134'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc132_sql.test.py'), '__name__': 'lc134'}
exec(compile(setup, 'lc132-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, PART, U1, WS, WSP = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'PART', 'U1', 'WS', 'WSP'])
apply('lc133', S('20261210100000_lc133_meta_messenger_tags.sql'))
# an old follow lead from before the queue (the backfill must pick it up), and one already in a DM
OLD = PG("insert into public.smm_leads(workspace_id, platform, handle, source, trigger) values ('%s', 'instagram', 'old_follower', 'follow_draft', 'follow') returning id" % WS)
DMD = PG("insert into public.smm_leads(workspace_id, platform, handle, source, trigger) values ('%s', 'instagram', 'talking', 'follow_draft', 'follow') returning id" % WS)
PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, origin) values ('%s', '%s', 'in', 'hey coach', 'import')" % (WS, DMD))
apply('lc134', S('20261210200000_lc134_outbound_queue.sql'))
apply('lc134 again', S('20261210200000_lc134_outbound_queue.sql'))
J = lambda o: json.dumps(o).replace("'", "''")
I = lambda p, ws=None: PG("select public._smm_interaction('%s', '%s')" % (ws or WS, J(p)))
st = lambda h, plat='instagram': PG("select json_build_object('s', queue_state, 'k', queue_kind, 'o', queue_opener, 'stage', stage, 'tags', tags) from public.smm_leads where workspace_id = '%s' and platform = '%s' and lower(handle) = '%s'" % (WS, plat, h))
ok(PG("select count(*) from public.smm_interactions where lead_id = '%s'" % OLD) == 1 and st('old_follower')['s'] == 'open', 'backfill: an old follow lead is in the queue once (also after a second run)')
ok(st('talking')['s'] is None, 'someone already in a DM is never in the queue')

# ---------- follows, likes, comments ----------
r = I({'platform': 'instagram', 'kind': 'follow', 'handle': '@Anna.Chess', 'name': 'Anna', 'source': 'api'})
ok(r['ok'] and r['new'] and r['state'] == 'open', 'a new follow is open in the queue: ' + json.dumps(r))
a = st('anna.chess')
ok(a['k'] == 'follow' and 'thanks for the follow' in a['o'].lower(), 'follow opener: ' + a['o'])
ok(not I({'platform': 'instagram', 'kind': 'follow', 'handle': 'anna.chess'})['new'], 'the same follow again is not new (dedupe)')
I({'platform': 'instagram', 'kind': 'like', 'handle': 'bob_1200', 'post_id': 'p1'})
ok(st('bob_1200')['k'] == 'like' and 'like' in st('bob_1200')['o'].lower(), 'like opener (the workspace\'s own like opener wins): ' + st('bob_1200')['o'])
I({'platform': 'instagram', 'kind': 'comment', 'handle': 'bob_1200', 'text': 'How do I stop hanging my pieces in blitz?', 'comment_id': 'c-1', 'post_id': 'p1', 'caption': 'Stop blundering in 3 steps'})
b = st('bob_1200')
ok(b['k'] == 'comment' and '“How do I stop hanging my pieces in blitz?”' in b['o'] and 'Good question' in b['o'], 'a comment beats the like; the opener quotes it and answers a question: ' + b['o'])
I({'platform': 'instagram', 'kind': 'comment', 'handle': 'carl', 'text': 'This video is amazing, thank you!', 'comment_id': 'c-2'})
ok('Glad it helped' in st('carl')['o'], 'praise gets a thank-you opener: ' + st('carl')['o'])
I({'platform': 'instagram', 'kind': 'comment', 'handle': 'dina', 'text': 'I am 1350 on chess.com and stuck', 'comment_id': 'c-3'})
ok('holding you back' in st('dina')['o'], 'a rating in the comment gets the next-step question: ' + st('dina')['o'])
long = 'x' * 200
I({'platform': 'instagram', 'kind': 'comment', 'handle': 'longtalk', 'text': long, 'comment_id': 'c-9'})
ok(len(st('longtalk')['o']) < 260 and '…' in st('longtalk')['o'], 'a long comment is shortened in the opener (the card keeps the full text)')
full = q("select public.smm_queue('%s', '%s')" % (WS, J({'kind': 'comment'})), OWN)
ok(any(x['comment'] == long for x in full['items']), 'the queue card carries the full comment text')

# ---------- private / cannot get a DM ----------
I({'platform': 'instagram', 'kind': 'follow', 'handle': 'secret_one', 'is_private': True})
ok(st('secret_one')['s'] == 'unreachable', 'a private follower is out of the open queue at once')
I({'platform': 'tiktok', 'kind': 'follow', 'handle': 'nodm', 'can_message': False})
ok(st('nodm', 'tiktok')['s'] == 'unreachable', 'cannot get a DM: out of the open queue')
I({'platform': 'instagram', 'kind': 'comment', 'handle': 'secret_two', 'is_private': True, 'text': 'nice', 'comment_id': 'c-4'})
ok(st('secret_two')['s'] == 'open', 'a private account that commented this week stays open (one private reply is possible)')
I({'platform': 'instagram', 'kind': 'comment', 'handle': 'secret_three', 'is_private': True, 'text': 'nice', 'comment_id': 'c-5', 'at': '2026-01-01T10:00:00Z'})
ok(st('secret_three')['s'] == 'unreachable', 'a private account with only an old comment is out')
I({'platform': 'instagram', 'kind': 'follow', 'handle': 'secret_one', 'is_private': False})
ok(st('secret_one')['s'] == 'open', 'new data that says public brings the person back')

# ---------- a DM later takes the person out ----------
cl = PG("select id from public.smm_leads where workspace_id = '%s' and handle = 'carl'" % WS)
PG("insert into public.smm_messages(workspace_id, lead_id, dir, body) values ('%s', '%s', 'in', 'hi!')" % (WS, cl))
ok(st('carl')['s'] is None, 'a message from them takes the person out of the queue')
I({'platform': 'instagram', 'kind': 'like', 'handle': 'carl', 'post_id': 'p9'})
ok(st('carl')['s'] is None, 'and a later like does not bring them back')

# ---------- the list ----------
qq = q("select public.smm_queue('%s', '%s')" % (WS, J({})), OWN)
c = qq['counts']
ok(c.get('instagram:follow') == 3 and c.get('instagram:comment', 0) >= 4 and c.get('tiktok:follow') is None and qq['totals']['unreachable'] == 2, 'counts per channel and kind (open only), unreachable apart: ' + json.dumps(qq['counts']) + ' ' + json.dumps(qq['totals']))
ks = [(x['platform'], x['kind']) for x in qq['items']]
ok(ks == sorted(ks, key=lambda t: (['instagram', 'tiktok', 'facebook'].index(t[0]), ['follow', 'comment', 'like'].index(t[1]))), 'ordered: channel, then follows, comments, likes')
ig_f = q("select public.smm_queue('%s', '%s')" % (WS, J({'platform': 'instagram', 'kind': 'follow'})), OWN)
ok(len(ig_f['items']) == 3 and all(x['kind'] == 'follow' for x in ig_f['items']), 'filter Instagram > Follows')
un = q("select public.smm_queue('%s', '%s')" % (WS, J({'view': 'unreachable'})), OWN)
ok(len(un['items']) == 2 and any(x['is_private'] for x in un['items']), 'the Not reachable list')
ok(q("select public.smm_queue('%s', '{}')" % WS, U1).get('error') == 'not_allowed', 'a member without a role sees nothing')

# ---------- Sent ----------
an = PG("select id from public.smm_leads where workspace_id = '%s' and handle = 'anna.chess'" % WS)
r = q("select public.smm_queue_sent('%s', '%s', 'hey Anna, thanks for the follow. How is your chess going?')" % (WS, an), OWN)
a = st('anna.chess')
m = PG("select json_build_object('b', body, 'by', sent_by) from public.smm_messages where lead_id = '%s' and dir = 'out'" % an)
ok(r['ok'] and r['today'] == 1 and a['s'] == 'sent' and a['stage'] == 1 and m['by'] == 'manual' and m['b'].startswith('hey Anna'), 'Sent: our message (manual), step 1, out of the open queue, counted today')
ok('Fase 1: Opener' in a['tags'], 'Sent puts the lead in the pipeline as Fase 1: ' + json.dumps(a['tags']))
ok(q("select public.smm_queue_sent('%s', '%s', 'again')" % (WS, an), OWN).get('already'), 'Sent twice does nothing')
ok(q("select public.smm_queue('%s', '%s')" % (WS, J({'view': 'sent'})), OWN)['items'][0]['handle'] == 'anna.chess', 'the Sent list')

# ---------- Trash, Clear, Restore ----------
bb = PG("select id from public.smm_leads where workspace_id = '%s' and handle = 'bob_1200'" % WS)
ok(q("select public.smm_queue_trash('%s', array['%s']::uuid[])" % (WS, bb), OWN)['trashed'] == 1 and st('bob_1200')['s'] == 'trashed', 'Trash')
r = q("select public.smm_queue_import('%s', '%s')" % (WS, J([{'platform': 'instagram', 'kind': 'like', 'handle': 'bob_1200', 'post_id': 'p77'}])), OWN)
ok(st('bob_1200')['s'] == 'trashed', 'a trashed person stays out after a new import')
ok(q("select public.smm_queue_restore('%s', '%s')" % (WS, bb), OWN)['state'] == 'open', 'Restore brings them back')
ok(q("select public.smm_queue_clear('%s', '%s')" % (WS, J({'platform': 'instagram', 'kind': 'comment'})), OWN).get('error') == 'confirm', 'Clear this list asks a confirm')
r = q("select public.smm_queue_clear('%s', '%s')" % (WS, J({'platform': 'instagram', 'kind': 'comment', 'confirm': True})), OWN)
ok(r['trashed'] >= 3 and qq is not None and q("select public.smm_queue('%s', '%s')" % (WS, J({'platform': 'instagram', 'kind': 'comment'})), OWN)['items'] == [], 'Clear this list: Instagram comments back to 0: ' + json.dumps(r))
ok(q("select public.smm_queue('%s', '%s')" % (WS, J({'platform': 'instagram', 'kind': 'follow'})), OWN)['items'] != [], 'other lists are untouched')
ok(q("select public.smm_queue_trash('%s', array['%s']::uuid[])" % (WS, bb), U1).get('error') == 'not_allowed', 'Trash needs an editor')

# ---------- the import ----------
rows = [{'platform': 'tiktok', 'kind': 'follow', 'handle': 'tt_fan1'}, {'platform': 'tiktok', 'kind': 'follow', 'handle': 'tt_fan1'}, {'platform': 'tiktok', 'kind': 'follow', 'handle': 'bad handle!'},
        {'platform': 'instagram', 'kind': 'follow', 'handle': 'talking'}, {'platform': 'instagram', 'kind': 'follow', 'handle': 'priv8', 'is_private': True},
        {'platform': 'facebook', 'kind': 'follow', 'ext_user': 'name:jan peeters', 'name': 'Jan Peeters'}]
r = q("select public.smm_queue_import('%s', '%s')" % (WS, J(rows)), OWN)
ok(r['ok'] and r['added'] == 4 and r['duplicates'] == 1 and r['invalid'] == 1 and r['unreachable'] == 1 and r['in_dm'] == 1, 'import numbers: new, already known, invalid, not reachable, already in a DM: ' + json.dumps(r))
fbj = PG("select json_build_object('s', queue_state, 'n', display_name, 'o', queue_opener) from public.smm_leads where workspace_id = '%s' and platform = 'facebook'" % WS)
ok(fbj['s'] == 'open' and fbj['n'] == 'Jan Peeters', 'a Facebook follower known by name only is in the queue: ' + json.dumps(fbj))
ok(q("select public.smm_queue_import('%s', '%s')" % (WS, J([{'handle': 'x'}] * 5001)), OWN).get('error') == 'too_many', 'at most 5,000 rows per call')
ok(q("select public.smm_queue_refresh('%s')" % WS, OWN)['ok'], 'refresh after a sync')
ok(q("select public.smm_queue_settings_save('%s', '%s')" % (WS, J({'queue_daily_limit': 9999})), OWN)['queue_daily_limit'] == 500, 'the daily limit is clamped to 500')
ok(q("select public.smm_queue_opener_save('%s', '%s', 'my own words')" % (WS, bb), OWN)['ok'] and PG("select queue_opener from public.smm_leads where id = '%s'" % bb) == 'my own words', 'an edited opener is kept')

# ---------- security ----------
for f in ["_smm_interaction('%s', '{}')" % WS, "_smm_queue_lead('%s')" % bb, "_smm_queue_refresh('%s')" % WS, "_smm_queue_opener('%s', '%s', 'follow', '')" % (WS, bb)]:
    ok(q("select public." + f, OWN).get('_error'), 'members cannot call ' + f.split('(')[0])
ok(q("select public.smm_queue('%s', '{}')" % WS, None, 'anon').get('_error'), 'anon cannot read the queue')
ok(PG("select count(*) from information_schema.role_table_grants where table_name = 'smm_interactions' and grantee in ('anon', 'authenticated')") == 0, 'the interactions table has no grants')
print('%d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
