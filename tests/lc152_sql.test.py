#!/usr/bin/env python3
"""PostgreSQL test for LC152 (9.117.0), on the SQL chain of tests/lc150_sql.test.py: the reel goes to the person it is about.
A schedule of the DM road (p:t:<token>) goes into their DM thread, a member's schedule (p:u:<uid>) and a result (u:<uid>) into the
coach chat, a piece of feedback (f:<id>) follows its token or account; only our bucket or a YouTube link, only the owner, the log
and the "reel sent" list. Run: python3 tests/lc152_sql.test.py (PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc150_sql.test.py')).read()
setup = src[:src.index("# ================= 1. history =================")]
g = {'__file__': os.path.join(ROOT, 'tests', 'lc150_sql.test.py'), '__name__': 'lc152'}
exec(compile(setup.replace("DB = 'lc150'", "DB = 'lc152'"), 'lc150-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, U1, U2 = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1', 'U2'])
G = g['g']['g']
apply('lc152', S('20261219200000_lc152_reel_send.sql'))
apply('lc152 again', S('20261219200000_lc152_reel_send.sql'))
URL = 'https://abc.supabase.co/storage/v1/object/public/lc147-videos/reviews/0123456789abcdef.webm'

# a schedule of the DM road: into their DM thread
PG("insert into public.lc126_invites(token, name) values ('tokRE000001', 'Rita') on conflict do nothing")
r = q("select public.lc152_reel_send('p:t:tokRE000001', '%s', 'Look at this')" % URL, OWN)
ok(r.get('ok') and r.get('to') == 'dm', 'a DM-road schedule goes into their DM thread: %s' % r)
ok(PG("select count(*) from public.lc129_guest where token = 'tokRE000001' and kind = 'owner' and cta->>'video' = '%s'" % URL) in ('1', 1), 'the message carries the video')
# a member's schedule and a result: the coach chat
r = q("select public.lc152_reel_send('p:u:%s', '%s', '')" % (U1, URL), OWN)
ok(r.get('ok') and r.get('to') == 'chat', "a member's schedule goes into the coach chat: %s" % r)
ok(PG("select count(*) from public.lc72_msgs where user_id = '%s' and from_owner and cta->>'video' = '%s' and body like 'I made a short video%%'" % (U1, URL)) in ('1', 1), 'an empty note gets the default text')
r = q("select public.lc152_reel_send('u:%s', 'https://youtube.com/shorts/abcDEF12345', 'Your result')" % U2, OWN)
ok(r.get('ok') and r.get('to') == 'chat', 'a result with a YouTube link: %s' % r)
# feedback: its token wins
PG("insert into public.lc141_feedback(device, token, praise) values ('dev-fb000001', 'tokRE000001', 'Great app')")
fid = PG("select max(id) from public.lc141_feedback where token = 'tokRE000001'")
r = q("select public.lc152_reel_send('f:%s', '%s', 'Thanks')" % (fid, URL), OWN)
ok(r.get('ok') and r.get('to') == 'dm', 'feedback follows its invite token: %s' % r)
# refusals
ok(q("select public.lc152_reel_send('p:t:tokRE000001', 'https://evil.example.com/x.webm', '')", OWN).get('error') == 'bad_url', 'another address is refused')
ok(q("select public.lc152_reel_send('x:sched', '%s', '')" % URL, OWN).get('error') == 'bad_ref', 'an example ref is refused')
ok(q("select public.lc152_reel_send('p:t:tokNOBODY01', '%s', '')" % URL, OWN).get('error') == 'unknown', 'nobody behind the ref: unknown')
ok('_error' in q("select public.lc152_reel_send('p:t:tokRE000001', '%s', '')" % URL, U1), 'a member cannot send')
ok('_error' in q("select public.lc152_reel_send('p:t:tokRE000001', '%s', '')" % URL, None, 'anon'), 'a guest cannot send')
ok(PG("select length(body) from public.lc72_msgs where user_id = '%s' order by id desc limit 1" % U2) is not None, 'the YouTube send landed')
r = q("select public.lc152_reel_send('u:%s', '%s', '%s')" % (U1, URL, '<script>' + 'x' * 2000), OWN)
ok(PG("select (length(body) <= 1500 and body not like '%%<%%')::text from public.lc72_msgs where user_id = '%s' order by id desc limit 1" % U1) in ('true', True), 'the note is cut to 1500 letters, no angle brackets')
# the list
r = q("select public.lc152_reel_list()", OWN)
ok(r.get('ok') and set(r.get('sent', {}).keys()) >= {'p:t:tokRE000001', 'p:u:%s' % U1, 'u:%s' % U2, 'f:%s' % fid}, 'the "reel sent" list: %s' % list(r.get('sent', {}).keys()))
ok('_error' in q("select public.lc152_reel_list()", U1), 'a member cannot read the list')
ok(PG("select count(*) from information_schema.role_table_grants where table_name = 'lc152_reels' and grantee in ('anon', 'authenticated')") in ('0', 0), 'no table grants')

print('\n%d passed, %d failed' % (G['P'], G['F']))
raise SystemExit(1 if G['F'] else 0)
