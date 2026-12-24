#!/usr/bin/env python3
"""PostgreSQL test for sql/20261224700000_lc166_push.sql (LC166): switching messages on and off per device, only real push services as an address,
at most 4 devices each, another chess name starts counting from now, the newest unseen message per device (guest DM, coach chat, the owner), never while
somebody is typing, who is due for a look at his games, the owner's numbers, nothing readable for anon, a deleted account takes its devices along.
Run: python3 tests/lc166_sql.test.py (needs a local PostgreSQL 16). tests/push.test.mjs uses the database it leaves behind."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc132_sql.test.py')).read()
setup = src[:src.index('# ---------- style and default openers ----------')].replace("DB = 'lc132'", "DB = 'lc166'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc132_sql.test.py'), '__name__': 'lc166'}
exec(compile(setup, 'lc132-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, PART, U1, U2, WS = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'PART', 'U1', 'U2', 'WS'])
apply('threads', "create table if not exists public.lc72_threads (user_id uuid primary key, email text not null default '', name text not null default 'Member', last_at timestamptz not null default now(), last_body text not null default '', owner_unread int not null default 0, member_unread int not null default 0, priority boolean not null default false, created_at timestamptz not null default now());")
apply('later kinds', "alter table public.lc129_guest drop constraint if exists lc129_guest_kind_check; alter table public.lc129_guest add constraint lc129_guest_kind_check check (kind in ('chat', 'welcome', 'feedback', 'pro', 'trigger', 'owner', 'import', 'schedule'));")
apply('lc166', S('20261224700000_lc166_push.sql')); apply('lc166 again', S('20261224700000_lc166_push.sql'))
D1, D2, D3 = 'd-push1aaaaaaaaa', 'd-push2bbbbbbbbb', 'd-pushowner00000'
KEY, AUTH = 'B' + 'A' * 86, 'a' * 22
def sub(dev, end, uid=None, tok=None, **kw):
    p = dict(endpoint=end, p256dh=KEY, auth=AUTH, tz='Europe/Brussels'); p.update(kw)
    return q("select public.lc166_sub('%s', %s, '%s'::jsonb)" % (dev, "'%s'" % tok if tok else 'null', json.dumps(p)), uid, None if uid else 'anon')
F = 'https://fcm.googleapis.com/fcm/send/'
ok(q("select public.lc166_pub()", None, 'anon') == {'ok': False, 'error': 'not_ready'}, 'no key yet: the app shows nothing')
for bad in ('https://evil.example.com/x/aaaaaaaaaaaaaaa', 'http://fcm.googleapis.com/fcm/send/aaaaaaa', 'https://fcm.googleapis.com.evil.com/aaaaaaaaaa', 'https://fcm.googleapis.com:8443/aaaaaaaaaaaa', 'https://evilpush.apple.com.x/aaaaaaaaaa'):
    ok(sub(D1, bad).get('error') == 'bad_input', 'refused address: ' + bad)
ok(sub(D1, F + 'one', p256dh='short').get('error') == 'bad_input' and sub('x', F + 'one').get('error') == 'bad_device', 'a bad key or device is refused')
r = sub(D1, F + 'one', site='chesscom', username='student_one'); ok(r.get('ok') and r['games'] and r['messages'] and r['username'] == 'student_one', 'switched on: ' + json.dumps(r))
for h in ('https://web.push.apple.com/QABCDEFGHIJ', 'https://updates.push.services.mozilla.com/wpush/v2/abcdef', 'https://db5p.notify.windows.com/w/?token=abc'):
    ok(sub(D2, h).get('ok'), 'accepted: ' + h.split('/')[2])
r = sub(D1, F + 'one', games=False); ok(r['games'] is False and r['username'] == 'student_one' and str(PG("select count(*) from public.lc166_subs where device = '%s'" % D1)) == '1', 'one switch changed, the name stays, still one row')
PG("update public.lc166_subs set last_game_at = now() - interval '5 days' where device = '%s'" % D1)
sub(D1, F + 'one', site='chesscom', username='Student_One', games=True); ok(PG("select last_game_at < now() - interval '4 days' from public.lc166_subs where device = '%s'" % D1) in ('t', 'true', 'True', True), 'the same name in capitals: keeps counting')
sub(D1, F + 'one', site='lichess', username='other_name'); ok(PG("select last_game_at > now() - interval '1 minute' from public.lc166_subs where device = '%s'" % D1) in ('t', 'true', 'True', True), 'another name: the games of the past are never announced')
for i in range(6): sub(D2, F + 'many%d' % i)
ok(str(PG("select count(*) from public.lc166_subs where device = '%s'" % D2)) == '4', 'at most 4 addresses for one device')
ok(sub(D1, F + 'one', tz='Not/AZone').get('ok') and PG("select tz from public.lc166_subs where device = '%s'" % D1) == 'Europe/Brussels', 'an unknown time zone falls back')
# messages
PG("insert into public.lc126_invites(token, name) values ('tokPUSH01', 'Anna B') on conflict do nothing")
PG("delete from public.lc166_subs"); sub(D1, F + 'guest', tok='tokPUSH01', site='chesscom', username='student_one'); PG("update public.lc166_subs set last_msg_at = now() - interval '1 hour'")
def M():
    r = PG("select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from public._lc166_msgs(50) x"); return json.loads(r) if isinstance(r, str) else r
ok(M() == [], 'no message: nothing')
PG("insert into public.lc129_guest(token, from_owner, kind, body, created_at) values ('tokPUSH01', true, 'owner', 'first', now() - interval '9 minutes'), ('tokPUSH01', true, 'schedule', 'Training day', now() - interval '5 minutes'), ('tokPUSH01', true, 'feedback', 'a draft', now() - interval '4 minutes'), ('tokPUSH01', true, 'import', 'old', now() - interval '3 minutes')")
PG("update public.lc129_guest set status = 'draft' where body = 'a draft'")
m = M(); ok(len(m) == 1 and m[0]['body'] == 'Training day' and m[0]['member'] is False, 'the newest sent message, no drafts, no imported lines: ' + json.dumps([x['body'] for x in m]))
PG("insert into public.lc129_guest(token, from_owner, kind, body) values ('tokPUSH01', false, 'chat', 'I am typing now')"); ok(M() == [], 'never while the person is in the chat')
PG("update public.lc129_guest set created_at = now() - interval '10 minutes' where body = 'I am typing now'"); ok(len(M()) == 1, 'again when he stopped')
PG("update public.lc166_subs set messages = false"); ok(M() == [], 'messages switched off: nothing'); PG("update public.lc166_subs set messages = true")
sub(D3, F + 'owner', uid=OWN); PG("update public.lc166_subs set last_msg_at = now() - interval '1 hour' where owner"); m = [x for x in M() if x['owner']]
ok(len(m) == 1 and m[0]['who'] == 'Anna B' and m[0]['body'] == 'I am typing now', 'the owner hears what a player writes: ' + json.dumps(m))
sub(D2, F + 'member', uid=U1); PG("update public.lc166_subs set last_msg_at = now() - interval '1 hour' where uid = '%s'" % U1)
PG("insert into public.lc72_threads(user_id, name, member_unread) values ('%s', 'Bo', 0) on conflict (user_id) do update set member_unread = 0" % U1); PG("insert into public.lc72_msgs(user_id, from_owner, kind, body, created_at) values ('%s', true, 'auto', 'Hello Bo', now() - interval '2 minutes')" % U1)
ok(not [x for x in M() if x['member'] and not x['owner']], 'a message he already read is not announced'); PG("update public.lc72_threads set member_unread = 1 where user_id = '%s'" % U1)
ok([x['body'] for x in M() if x['member'] and not x['owner']] == ['Hello Bo'], 'an unread coach message is')
# due
DUE = lambda: int(PG("select count(*) from public._lc166_due(80)"))
ok(DUE() == 1, 'due for a look at the games: only who gave a chess name, never the owner: %d' % DUE()); PG("update public.lc166_subs set next_at = now() + interval '5 minutes'"); ok(DUE() == 0, 'not again before the time')
a = q("select public.lc166_admin()", OWN); ok(a.get('ok') and a['devices'] == 3 and a['mine'] == 1, 'the owner sees the numbers: ' + json.dumps(a))
ok(all('_error' in q(x, None, 'anon') for x in ("select public.lc166_admin()", "select * from public.lc166_subs", "select * from public.lc166_keys", "select public._lc166_due(5)")) and '_error' in q("select public.lc166_admin()", U1), 'nothing of this is readable for a visitor or a member')
ok(q("select public.lc166_off('%s', '%s')" % (D2, F + 'guest'), None, 'anon').get('ok') and int(PG("select count(*) from public.lc166_subs where endpoint = '%s'" % (F + 'guest'))) == 1, 'another device cannot switch mine off')
q("select public.lc166_off('%s', '%s')" % (D1, F + 'guest'), None, 'anon'); ok(int(PG("select count(*) from public.lc166_subs where endpoint = '%s'" % (F + 'guest'))) == 0, 'switched off: the address is gone')
PG("insert into auth.users(id, email) values ('00000000-0000-0000-0000-00000000abcd', 'gone@example.com') on conflict do nothing"); sub('d-gone0000000000', F + 'gone', uid='00000000-0000-0000-0000-00000000abcd'); PG("delete from auth.users where id = '00000000-0000-0000-0000-00000000abcd'")
ok(int(PG("select count(*) from public.lc166_subs where endpoint = '%s'" % (F + 'gone'))) == 0, 'a deleted account takes its devices along')
print('\n%d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
