#!/usr/bin/env python3
"""PostgreSQL test for LC148 (9.113.0), on the SQL chain of tests/lc147_sql.test.py: the no-account demo game (a loss with a real
mistake near the rating), the training-day reminder (once a day, the right day and hour, never to the owner), feedback per feature
(once per feature, 6 a day), the student review (only our bucket or YouTube, to the DM or the coach chat, into the Student reviews
course), proof candidates (consent, once a week, the name only with permission) -> the landing's Proof Queue on approval only, owner
functions closed to anon. Run: python3 tests/lc148_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc132_sql.test.py')).read()
setup = src[:src.index('# ---------- style and default openers ----------')].replace("DB = 'lc132'", "DB = 'lc148'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc132_sql.test.py'), '__name__': 'lc148'}
exec(compile(setup, 'lc132-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, PART, U1, U2, WS = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'PART', 'U1', 'U2', 'WS'])
apply('lc133', S('20261210100000_lc133_meta_messenger_tags.sql'))
apply('lc134', S('20261210200000_lc134_outbound_queue.sql'))
apply('paying stub', """create or replace function public._lc100_paying(p_email text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.licenses where lower(email) = lower(p_email) and tier >= 2 and not revoked) $$;
alter table public.lc45_payment_events add column if not exists tier text, add column if not exists product text, add column if not exists session_id text,
  add column if not exists kind text, add column if not exists subscription_id text, add column if not exists updated_at timestamptz;
create table if not exists public.lc36_token_credits (id bigserial primary key, email text, tokens int, pack text, amount_cents int, session_id text, created_at timestamptz default now(), claimed_at timestamptz, claimed_owner text);
create table if not exists public.lc70_grants (email text, item_id text, source text, ref text, tokens int, amount_cents int, created_at timestamptz default now());""")
apply('lc135', S('20261210300000_lc135_dm_tour_checkin.sql'))
apply('lc136', S('20261210400000_lc136_onboarding_links.sql'))
apply('lc137', S('20261210500000_lc137_funnel_dashboard.sql'))
apply('lc138', S('20261210600000_lc138_plan_offer_flow.sql'))
apply('lc94', S('20261118100000_lc94_funnel.sql'))
apply('lc94 excluded', "create table if not exists public.lc94_excluded (aid text primary key, why text not null default 'owner', at timestamptz not null default now());")
apply('lc139', S('20261211100000_lc139_leak_sealer.sql'))
apply('lc140', S('20261213100000_lc140_dm_first.sql'))
apply('lc140 again', S('20261213100000_lc140_dm_first.sql'))

apply('lc141', S('20261213200000_lc141_content_consent_feedback.sql'))
apply('lc141 again', S('20261213200000_lc141_content_consent_feedback.sql'))
apply('lc143', S('20261216100000_lc143_testers.sql')) if False else None
apply('lc147', S('20261217100000_lc146_lc147_translate_students_video.sql'))
apply('lc147 again', S('20261217100000_lc146_lc147_translate_students_video.sql'))

apply('stubs 148', """create table if not exists public.my_master_games (id text primary key, pgn text, color text, my_rating int, result text, blunder int default 0, mistake int default 0, plies int, opening text, end_time timestamptz);
create table if not exists public.rv_items (id bigserial primary key, title text, category text, level text, summary text, video_url text, pgn text, thumb text, visible boolean default true, sort int default 0);
create table if not exists public.lc72_land_items (id bigserial primary key, kind text check (kind in ('love','proof')), visible boolean default true, pinned boolean default false, sort int default 0, name text, role text,
  site text default '' check (site in ('','chesscom','lichess','other')), start_r int, peak_r int, days int, body text, shot text, link text);""")
apply('lc148', S('20261217200000_lc148_value_results_proof.sql'))
apply('lc148 again', S('20261217200000_lc148_value_results_proof.sql'))
D1, D2, D3 = 'd-dev1aaaaaaaaaa', 'd-dev2bbbbbbbbbb', 'd-dev3cccccccccc'
# ================= 1. the demo game =================
PG("""insert into public.my_master_games(id, pgn, color, my_rating, result, blunder, mistake, plies, opening, end_time) values
 ('g1', '[White "Lanckrietchess_YT"]\n[Black "Opponent"]\n[Site "https://lichess.org/abcd1234"]\n[Link "https://www.chess.com/game/live/123"]\n\n1. e4 e5 *', 'w', 1010, 'loss', 1, 0, 60, 'Italian', '2024-03-01'),
 ('g2', '1. d4 d5 *', 'b', 1020, 'loss', 0, 0, 60, 'QGD', '2024-03-02'),
 ('g3', '1. e4 c6 *', 'w', 1030, 'win', 1, 1, 60, 'Caro', '2024-03-03'),
 ('g4', '1. c4 e5 *', 'b', 1900, 'loss', 0, 1, 80, 'English', '2025-01-01'),
 ('g5', '1. e4 e6 *', 'w', 1005, 'loss', 1, 0, 8, 'French', '2024-03-04')""")
d = q("select public.lc148_demo_game(1000)", None, 'anon')
ok('chess.com/game' not in d.get('pgn', 'x') and 'lichess.org' not in d.get('pgn', 'x') and '1. e4 e5' in d.get('pgn', ''), 'no game address leaves the database (it leads to the opponent): ' + json.dumps(d.get('pgn')))
ok(d.get('ok') and d['id'] == 'g1' and d['rating'] == 1010 and d['date'] == '2024-03-01', 'a loss with a real mistake near the rating (not a clean loss, not a win, not a short game): ' + json.dumps(d))
d2 = q("select public.lc148_demo_game(1700)", None, 'anon')
ok(d2.get('ok') and d2['id'] == 'g4', 'nothing within 250: the window widens: ' + str(d2.get('id')))
ok(q("select public.lc148_demo_game(5000)", None, 'anon').get('ok') is not None, 'a silly rating is clamped, no error')
# ================= 2. the training-day reminder =================
PG("insert into public.lc126_invites(token, name) values ('tokSC000001', 'Anna')")
dow = int(PG("select extract(dow from now() at time zone 'UTC')::int"))
r = q("select public.lc148_sched_set('%s', 'tokSC000001', array[%d, 9, %d], 0, 'Check their last move', '[{\"title\": \"Think: your leak\", \"min\": 15}]', true)" % (D1, dow, dow), None, 'anon')
ok(r.get('ok') and r['days'] == [dow], 'days cleaned (0-6, no doubles): ' + json.dumps(r))
ok(q("select public.lc148_sched_set('bad!', null, array[1], 0, '', '[]', true)", None, 'anon').get('error') == 'bad_device', 'a bad device is refused')
PG("update public.lc148_sched set hour = 6 where device = '%s'" % D1)
hr = int(PG("select extract(hour from now() at time zone 'UTC')::int"))
n = PG("select public.lc148_sched_tick()")
body = PG("select replace(body, chr(10), ' | ') from public.lc129_guest where token = 'tokSC000001' and kind = 'schedule' order by id desc limit 1")
if hr >= 6:
    ok(str(n) == '1' and body and body.startswith('Training day. Today: Think: your leak, about 15 minutes.') and 'Your Working Point: Check their last move.' in body, 'the reminder on a training day, in the DM: ' + str(body))
    ok(str(PG("select public.lc148_sched_tick()")) == '0', 'never twice a day')
else:
    ok(str(n) == '0', 'before 06:00 nothing is sent')
    ok(True, 'skip')
PG("update public.lc148_sched set last_day = null, days = array[%d] where device = '%s'" % ((dow + 1) % 7, D1))
ok(str(PG("select public.lc148_sched_tick()")) == '0', 'not a training day: nothing')
q("select public.lc148_sched_set('%s', null, array[%d], 0, '', '[]', true)" % (D2, dow), U1, 'authenticated')
PG("update public.lc148_sched set hour = 6 where device = '%s'" % D2)
PG("insert into public.lc148_sched(device, uid, days, tz_min, hour) values ('%s', '%s', array[%d], 0, 6)" % (D3, OWN, dow))
before = PG("select count(*) from public.lc72_msgs where user_id = '%s'" % OWN)
PG("select public.lc148_sched_tick()")
if hr >= 6:
    ok(str(PG("select count(*) from public.lc72_msgs where user_id = '%s' and kind = 'auto' and body like 'Training day.%%'" % U1)) == '1', 'a member without a DM link gets it in the coach chat')
ok(PG("select count(*) from public.lc72_msgs where user_id = '%s'" % OWN) == before, 'never to the owner')
ok('_error' in q("select public.lc148_sched_tick()", None, 'anon'), 'anon cannot run the clock')
# ================= 3. feedback per feature =================
f1 = q("select public.lc148_feedback('%s', null, 'my-plan', 4, 'More <b>examples</b>')" % D1, None, 'anon')
ok(f1.get('ok') and PG("select improve from public.lc141_feedback where device = '%s' and feature = 'my-plan'" % D1).strip() == 'More  b examples /b', 'stored with the feature, no HTML: ' + str(PG("select improve from public.lc141_feedback where device = '%s' and feature = 'my-plan'" % D1)))
ok(q("select public.lc148_feedback('%s', null, 'my-plan', 5, '')" % D1, None, 'anon').get('dup'), 'once per feature per device')
ok(q("select public.lc148_feedback('%s', null, 'x y', 5, '')" % D1, None, 'anon').get('error') == 'bad_input' and q("select public.lc148_feedback('%s', null, 'trim', 9, '')" % D1, None, 'anon').get('error') == 'bad_input', 'a bad feature or rating is refused')
for i, f in enumerate(['system', 'schedule', 'eg-lab', 'mg-lab', 'kgames']):
    q("select public.lc148_feedback('%s', null, '%s', 3, '')" % (D1, f), None, 'anon')
ok(q("select public.lc148_feedback('%s', null, 'trim', 3, '')" % D1, None, 'anon').get('error') == 'slow_down', 'at most 6 a day per device')
# ================= 4. the student review =================
PG("insert into public.lc147_games(device, token, game_key, site, rating, color, result, opening, pgn) values ('%s', 'tokSC000001', 'cc:77', 'chesscom', 1180, 'w', 'loss', 'Italian', '[White \"Student\"] 1. e4 e5 2. Nf3 *')" % D1)
gid = PG("select id from public.lc147_games where game_key = 'cc:77'")
PG("insert into public.lc147_moments(game_id, ply, fen, san, best, kind, loss) values (%s, 8, 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', 'Nxe5', 'd3', 'bad', 31)" % gid)
mid = PG("select id from public.lc147_moments where game_id = %s" % gid)
ok(q("select public.lc148_review_send(%s, 'https://evil.com/x.webm', '', '')" % mid, OWN).get('error') == 'bad_url', 'only our bucket or YouTube')
ok(q("select public.lc148_review_send(%s, 'https://youtube.com.evil.com/watch?v=abcdefgh', '', '')" % mid, OWN).get('error') == 'bad_url', 'no look-alike YouTube host')
rs = q("select public.lc148_review_send(%s, 'https://youtu.be/dQw4w9WgXcQ', '', '')" % mid, OWN)
ok(rs.get('ok') and rs['to'] == 'dm' and rs.get('item'), 'sent to the DM and into the course: ' + json.dumps(rs))
vb = PG("select json_build_object('b', body, 'v', cta ->> 'video') from public.lc129_guest where token = 'tokSC000001' and kind = 'owner' order by id desc limit 1")
ok(vb['v'] == 'https://youtu.be/dQw4w9WgXcQ' and 'Use my chess username' in vb['b'], 'the video and the name question are in their DM')
it = PG("select json_build_object('c', category, 'l', level, 't', title, 's', summary) from public.rv_items where id = %s" % rs['item'])
ok(it['c'] == 'Student reviews' and it['l'] == '1000-1400' and it['t'] == 'Student review: Italian (1180)' and 'Nxe5' in it['s'], 'the course item: ' + json.dumps(it))
ok(PG("select used_at is not null from public.lc147_moments where id = %s" % mid) in ('t', True), 'the moment is marked used')
ok('_error' in q("select public.lc148_review_send(%s, 'https://youtu.be/dQw4w9WgXcQ', '', '')" % mid, U1) and '_error' in q("select public.lc148_review_send(%s, 'https://youtu.be/dQw4w9WgXcQ', '', '')" % mid, None, 'anon'), 'only the owner sends')
# ================= 5. proof =================
p1 = q("""select public.lc148_proof_add('%s', null, 'fixed', '{"name": "anna_b", "site": "chesscom", "body": "Fixed a Working Point."}')""" % D2, None, 'anon')
ok(p1.get('ok') and PG("select name from public.lc148_proof where device = '%s'" % D2) == '', 'no username permission = no name: ' + json.dumps(p1))
ok(q("""select public.lc148_proof_add('%s', null, 'fixed', '{"body": "again"}')""" % D2, None, 'anon').get('dup'), 'once a week per kind')
q("""select public.lc141_consent_set('%s', null, '{"username": true}')""" % D3, None, 'anon')
q("""select public.lc148_proof_add('%s', null, 'progress', '{"name": "bob_b", "site": "lichess", "body": "Mistakes per game: 4.0 -> 1.0", "start": "1200", "peak": "1290"}')""" % D3, None, 'anon')
ok(PG("select name from public.lc148_proof where device = '%s'" % D3) == 'bob_b', 'with the username permission the name is kept')
q("""select public.lc141_consent_set('%s', null, '{"master": false}')""" % D1, None, 'anon')
ok(q("""select public.lc148_proof_add('%s', null, 'graduate', '{}')""" % D1, None, 'anon').get('error') == 'no_consent', 'content permission off = refused')
PG("insert into public.lc94_excluded(aid, why) values ('d-testerdevice01', 'tester') on conflict do nothing")
ok(q("""select public.lc148_proof_add('d-testerdevice01', null, 'elo', '{}')""", None, 'anon').get('skipped') == 'excluded', 'testers and the owner never become proof')
ls_ = q("select public.lc148_proof_list('pending')", OWN)
ok(ls_.get('ok') and ls_['pending'] == 2, 'the owner sees what waits: ' + str(ls_.get('pending')))
ok('_error' in q("select public.lc148_proof_list('pending')", U1) and '_error' in q("select public.lc148_proof_list('pending')", None, 'anon'), 'only the owner sees it')
ok(str(PG("select count(*) from public.lc72_land_items")) == '0', 'nothing is on the landing page before a yes')
pid = PG("select id from public.lc148_proof where device = '%s'" % D3)
dc = q("select public.lc148_proof_decide(%s, true, 'Bob cut his mistakes per game from 4 to 1.')" % pid, OWN)
li = PG("select json_build_object('k', kind, 'v', visible, 'n', name, 's', site, 'b', body, 'r', start_r) from public.lc72_land_items where id = %s" % dc.get('item', 0))
ok(dc.get('ok') and li['k'] == 'proof' and li['v'] and li['n'] == 'bob_b' and li['s'] == 'lichess' and li['b'].startswith('Bob cut') and li['r'] == 1200, 'approved: one card in the Proof Queue: ' + json.dumps(li))
pid2 = PG("select id from public.lc148_proof where device = '%s'" % D2)
q("select public.lc148_proof_decide(%s, true, '')" % pid2, OWN)
ok(PG("select name from public.lc72_land_items order by id desc limit 1") == 'A Lanckriet Chess member', 'without the name permission: "A Lanckriet Chess member"')
ok(q("select public.lc148_proof_decide(%s, false, '')" % pid, OWN).get('error') == 'done', 'a decision is final')
ok('_error' in q("select public.lc148_proof_decide(%s, true, '')" % pid, None, 'anon'), 'anon cannot approve')
# ================= 6. the downsell fact =================
PG("delete from public.lc129_cfg; insert into public.lc129_cfg(id, settings) values (1, '{}'::jsonb)") if PG("select to_regclass('public.lc129_cfg') is not null") in ('t', True) else None
apply('lc148 third', S('20261217200000_lc148_value_results_proof.sql'))
ds = PG("select settings -> 'lc135' ->> 'downsell_body' from public.lc129_cfg where id = 1")
ok(ds and '304 to 2105 in less than 3 years' in ds and '355' not in ds, 'the book downsell tells the same story as everywhere else')
PG("update public.lc129_cfg set settings = jsonb_set(settings, '{lc135,downsell_body}', '\"My own text, {name}.\"') where id = 1")
apply('lc148 fourth', S('20261217200000_lc148_value_results_proof.sql'))
ok(PG("select settings -> 'lc135' ->> 'downsell_body' from public.lc129_cfg where id = 1") == 'My own text, {name}.', 'a text Kyenzo saved himself is never overwritten')

print('\n%d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
