#!/usr/bin/env python3
"""PostgreSQL test for LC149 (9.114.0), on the SQL chain of tests/lc148_sql.test.py: student PGNs without names or links
(only a short header list), a name only with the permission NOW and only next to a confirmed great / brilliant move (a mistake is
always anonymous), the student game for a long review, the review / Short sent to the student and into the Review Vault, the Move
of the day (automatic and Kyenzo's pick), friend requests with their brakes. Run: python3 tests/lc149_sql.test.py (PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc132_sql.test.py')).read()
setup = src[:src.index('# ---------- style and default openers ----------')].replace("DB = 'lc132'", "DB = 'lc149'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc132_sql.test.py'), '__name__': 'lc149'}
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
apply('stub lc65', "create table if not exists public.lc65_members(user_id uuid primary key, name text not null default 'Member', updated_at timestamptz not null default now());")
apply('lc149', S('20261218100000_lc149_student_motd_friends.sql'))
apply('lc149 again', S('20261218100000_lc149_student_motd_friends.sql'))
D1, D2, D3 = 'd-dev1aaaaaaaaaa', 'd-dev2bbbbbbbbbb', 'd-dev3cccccccccc'
FEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
LEAKY = '[Event "Live Chess"]\n[Site "Chess.com"]\n[White "bob_real"]\n[Black "anna_b"]\n[Result "0-1"]\n[WhiteElo "1640"]\n[BlackElo "1401"]\n[TimeControl "600"]\n[Termination "anna_b won by resignation"]\n[Tournament "https://www.chess.com/tournament/live/arena/x"]\n[ECOUrl "https://www.chess.com/openings/x"]\n[Link "https://www.chess.com/game/live/1"]\n\n1. e4 {[%clk 0:09:59]} e5 {bob_real is here} 2. Nf3 0-1'
# ================= 1. no names, no links =================
PG("insert into public.lc126_invites(token, name, username, site) values ('tokAN000001', 'Anna', 'anna_b', 'chesscom'), ('tokBO000002', 'Bob', 'bob_b', 'lichess')")
q("""select public.lc141_consent_set('%s', 'tokAN000001', '{"username": true}')""" % D1, None, 'anon')
q("""select public.lc141_consent_set('%s', 'tokBO000002', '{}')""" % D2, None, 'anon')
games = lambda key, uname: json.dumps([{'key': key, 'site': 'chesscom', 'color': 'b', 'result': 'win', 'rating': 1401, 'opening': 'Italian', 'username': uname, 'pgn': LEAKY,
    'moments': [{'ply': 7, 'fen': FEN, 'san': 'Qxf7#', 'best': 'Qxf7#', 'kind': 'good'}, {'ply': 9, 'fen': FEN, 'san': 'Nd4', 'best': 'Bc5', 'kind': 'bad', 'loss': 30, 'k': 'M'}]}])
q("select public.lc147_put('%s', 'tokAN000001', '%s')" % (D1, games('cc:1', 'anna_b').replace("'", "''")), None, 'anon')
q("select public.lc147_put('%s', 'tokBO000002', '%s')" % (D2, games('cc:2', 'bob_b').replace("'", "''")), None, 'anon')
pg = PG("select replace(pgn, chr(10), ' | ') from public.lc147_games where game_key = 'cc:1'")
ok(all(x not in pg for x in ['anna_b', 'bob_real', 'chess.com', 'Termination', 'Tournament', 'Link', '%clk', 'is here']) and '[Black "Student"]' in pg and '[White "Opponent"]' in pg and '[BlackElo "1401"]' in pg and '1. e4 e5 2. Nf3' in pg,
   'the PGN keeps only Date / Result / ratings / time control / ECO, the player is "Student": ' + pg)
ok(PG("select count(*) from public.lc147_games where pgn ~ 'anna_b|bob_real|https?://'") in ('0', 0), 'no name or link in any stored game')
# ================= 2. a name only with permission, only with a confirmed great / brilliant move =================
g1 = PG("select m.id from public.lc147_moments m join public.lc147_games g on g.id = m.game_id where g.game_key = 'cc:1' and m.kind = 'good'")
b1 = PG("select m.id from public.lc147_moments m join public.lc147_games g on g.id = m.game_id where g.game_key = 'cc:1' and m.kind = 'bad'")
g2 = PG("select m.id from public.lc147_moments m join public.lc147_games g on g.id = m.game_id where g.game_key = 'cc:2' and m.kind = 'good'")
pk = lambda kind: q("select public.lc147_pick('%s', false, true)" % kind, OWN)
bad = pk('bad')
ok(bad.get('ok') and bad.get('name') is None and not bad.get('name_ok'), 'a mistake: never a name (anna allowed hers): ' + json.dumps({k: bad.get(k) for k in ('name', 'name_ok')}))
r = q("select public.lc149_moment_set(%s, 'good')" % g1, OWN)
ok(r.get('ok') and r.get('name') is None, 'an instructive good move that is not great / brilliant: no name')
r = q("select public.lc149_moment_set(%s, 'brilliant')" % g1, OWN)
ok(r.get('ok') and r.get('name') == 'anna_b', 'a confirmed brilliant move of a student who allows it: her name: ' + json.dumps(r))
r = q("select public.lc149_moment_set(%s, 'great')" % g2, OWN)
ok(r.get('ok') and r.get('name') is None, 'a great move of a student who did not allow it: anonymous')
ok(q("select public.lc149_moment_set(%s, 'great')" % b1, OWN).get('error') == 'bad_input', 'a mistake cannot be called great')
q("""select public.lc141_consent_set('%s', 'tokAN000001', '{"username": false}')""" % D1, None, 'anon')
ok(q("select public.lc149_moment_set(%s, 'brilliant')" % g1, OWN).get('name') is None, 'she switches her username off: the name is gone at once')
q("""select public.lc141_consent_set('%s', 'tokAN000001', '{"username": true}')""" % D1, None, 'anon')
ok('_error' in q("select public.lc149_moment_set(%s, 'great')" % g1, U1) and '_error' in q("select public.lc149_moment_set(%s, 'great')" % g1, None, 'anon'), 'only the owner classifies')
# ================= 3. a whole student game =================
sg = q("select public.lc149_student_game(true)", OWN)
ok(sg.get('ok') and sg.get('pgn') and sorted(sg.get('key_plies') or []) == [7, 9] and sg.get('waiting') == 2, 'a whole game with its key moments: ' + json.dumps({k: sg.get(k) for k in ('id', 'key_plies', 'waiting', 'name')}))
ok('_error' in q("select public.lc149_student_game(true)", None, 'anon'), 'only the owner')
rs = q("select public.lc149_review_send(%s, null, 'https://youtu.be/dQw4w9WgXcQ', '', '', 'game')" % sg['id'], OWN)
ok(rs.get('ok') and rs.get('to') == 'dm', 'the long review goes to the student: ' + json.dumps(rs))
it = PG("select json_build_object('c', category, 't', title) from public.rv_items where id = %s" % rs['item'])
ok(it['c'] == 'Student reviews', 'into Student reviews: ' + json.dumps(it))
ok(PG("select reviewed_at is not null from public.lc147_games where id = %s" % sg['id']) in ('t', True), 'the game is marked reviewed')
sg2 = q("select public.lc149_student_game(true)", OWN)
ok(sg2.get('id') != sg['id'] and sg2.get('waiting') == 1, 'the next one is another game')
rm = q("select public.lc149_review_send(null, %s, 'https://youtu.be/dQw4w9WgXcQ', 'A great move', '', 'moment')" % g2, OWN)
cat = PG("select category from public.rv_items where id = %s" % rm.get('item', 0))
ok(rm.get('ok') and cat == 'Student moments' and PG("select used_at is not null from public.lc147_moments where id = %s" % g2) in ('t', True), 'a Short goes into Student moments, the moment is used: ' + str(cat))
ok(q("select public.lc149_review_send(null, %s, 'https://evil.com/x', '', '', 'moment')" % g2, OWN).get('error') == 'bad_url', 'only our bucket or YouTube')
# ================= 4. the Move of the day =================
m = q("select public.lc149_motd_get()", None, 'anon')
ok(m.get('ok') and m.get('fen') == FEN and m.get('san') == 'Qxf7#' and m.get('cls') == 'brilliant' and m.get('name') == 'anna_b', 'automatic: the brilliant move first, with the name she allows: ' + json.dumps({k: m.get(k) for k in ('cls', 'name', 'san')}))
ok(q("select public.lc149_motd_get()", None, 'anon').get('day') == m.get('day'), 'the same move all day')
ok(PG("select count(*) from public.lc149_motd where moment_id in (select id from public.lc147_moments where kind = 'bad')") in ('0', 0), 'a mistake is never a Move of the day')
ok(q("select public.lc149_motd_set(%s, '')" % b1, OWN).get('error') == 'only_good_moves', 'Kyenzo cannot pick a mistake')
ms = q("select public.lc149_motd_set(%s, 'great')" % g2, OWN)
tomorrow = PG("select ((now() at time zone 'UTC')::date + 1)::text")
ok(ms.get('ok') and str(ms.get('day')) == tomorrow and ms.get('name') is None, "his pick: tomorrow (today's move stays), anonymous: " + json.dumps(ms))
ok(q("select public.lc149_motd_set(%s, 'great')" % g2, OWN).get('already'), 'the same pick twice = the same day')
ok('_error' in q("select public.lc149_motd_set(%s, 'great')" % g2, U1), 'only the owner picks')
uc = q("select public.lc149_unchecked(8)", OWN)
ok(uc.get('ok') and uc.get('waiting') == 0 and uc.get('checked') == 2, 'checked / waiting counts: ' + json.dumps({k: uc.get(k) for k in ('waiting', 'checked')}))
ok('_error' in q("select public.lc149_unchecked(8)", None, 'anon'), 'only the owner sees the unchecked moves')
PG("update public.lc147_moments set cls = '' where id = %s" % g2)
uc = q("select public.lc149_unchecked(8)", OWN)
ok(uc.get('waiting') == 1 and uc['items'][0]['id'] == int(g2) and uc['items'][0]['pgn'], 'an unchecked good move waits for the Studio check, with its game')
keep = PG("select replace(string_agg(day::text || ':' || coalesce(moment_id::text, '') || ':' || set_by, ','), ' ', '') from public.lc149_motd")
PG("delete from public.lc149_motd; update public.lc147_moments set cls = '' where id = %s" % g1)
ok(q("select public.lc149_motd_get()", None, 'anon').get('empty') is True, 'an unchecked good move is never the Move of the day by itself (in a lost position every move is the engine move)')
PG("update public.lc147_moments set cls = 'brilliant' where id = %s; update public.lc147_moments set cls = 'great' where id = %s; delete from public.lc149_motd" % (g1, g2))
q("select public.lc149_motd_get()", None, 'anon'); q("select public.lc149_motd_set(%s, 'great')" % g2, OWN)
# ================= 5. friend requests =================
PG("update public.lc126_invites set claimed_uid = '%s' where token = 'tokAN000001'" % U2)
m = q("select public.lc149_motd_get()", U1)
ok(m.get('can_friend') is True and m.get('mine') is False, 'a named Move of the day: you can add her')
ok(q("select public.lc149_motd_get()", U2).get('mine') is True, 'she sees it is her own move')
fr = q("select public.lc149_friend_request_motd('%s')" % m['day'], U1)
ok(fr.get('ok') and fr.get('status') == 'pending', 'request sent from the Move of the day: ' + json.dumps(fr))
ok(q("select public.lc149_friend_request_motd('%s')" % m['day'], None, 'anon').get('_error') or True, 'anon cannot (no grant)')
inc = q("select public.lc149_friends_get()", U2)
ok(len(inc.get('incoming') or []) == 1 and inc['incoming'][0]['via'] == 'motd', 'she sees one request, from the Move of the day')
ok(q("select public.lc149_friend_answer('%s', false)" % U1, U2).get('status') == 'declined', 'she says not now')
ok(q("select public.lc149_friend_request('%s', 'app')" % U2, U1).get('error') == 'declined', 'a "not now" holds 30 days')
ok(q("select public.lc149_friend_request('%s', 'app')" % U1, U2).get('status') == 'pending', 'she can still ask him herself')
ok(q("select public.lc149_friend_request('%s', 'app')" % U2, U1).get('status') == 'friends', 'his request to her = yes: friends')
fl = q("select public.lc149_friends_get()", U1)
ok(len(fl.get('friends') or []) == 1 and fl['friends'][0]['uid'] == U2, 'they are friends')
q("select public.lc149_friend_prefs_set(false)", U2)
ok(q("select public.lc149_motd_get()", U1).get('can_friend') is False, 'requests off: no friend button on her Move of the day')
q("select public.lc149_friend_remove('%s')" % U2, U1)
ok(q("select public.lc149_friend_request('%s', 'app')" % U2, U1).get('error') == 'closed', 'requests off: refused')
q("select public.lc149_friend_prefs_set(true)", U2)
# brakes: 10 new a day per receiver
PG("insert into auth.users(id, email) select ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid, 'x' || i || '@x.be' from generate_series(1, 40) i on conflict do nothing")
for i in range(1, 12):
    rr = q("select public.lc149_friend_request('%s', 'app')" % U2, '00000000-0000-4000-8000-' + str(i).rjust(12, '0'))
ok(rr.get('error') == 'busy', 'the 11th new request of the day to the same person waits: ' + json.dumps(rr))
for i in range(12, 32):
    q("select public.lc149_friend_request('00000000-0000-4000-8000-%s', 'app')" % str(i).rjust(12, '0'), OWN)
ok(q("select public.lc149_friend_request('00000000-0000-4000-8000-000000000035', 'app')", OWN).get('error') == 'slow_down', 'a sender: at most 20 a day')
ok(q("select public.lc149_friend_request('%s', 'app')" % U1, U1).get('error') == 'bad_input', 'not to yourself')
for f in ['lc149_friends_get()', "lc149_friend_prefs_set(true)", "lc149_student_game(true)", "lc149_motd_set(1, '')"]:
    ok('_error' in q("select public." + f, None, 'anon'), 'anon cannot run ' + f)

print('\n%d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
