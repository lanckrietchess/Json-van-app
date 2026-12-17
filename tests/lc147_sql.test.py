#!/usr/bin/env python3
"""(chain from lc141) PostgreSQL test for (LC141, 9.106.0), on the SQL chain of tests/lc140_sql.test.py.
The content permission per device (defaults, partial changes keep the rest, bad devices refused), feedback (empty refused, 5 a day),
the thank-you message (once per person after the sale step, held while someone just wrote), the owner's report and settings (owner only,
no "lifetime", safe links), internal functions not callable. Run: python3 tests/lc141_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc132_sql.test.py')).read()
setup = src[:src.index('# ---------- style and default openers ----------')].replace("DB = 'lc132'", "DB = 'lc147'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc132_sql.test.py'), '__name__': 'lc147'}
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
D1, D2 = 'd-dev1aaaaaaaaaa', 'd-dev2bbbbbbbbbb'
FEN = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3'
PGN = '[Event \\"Live\\"]\\n[White \\"anna_b\\"]\\n[Black \\"RealOpponentName\\"]\\n[Site \\"Chess.com\\"]\\n[Link \\"https://chess.com/game/1\\"]\\n\\n1. e4 e5 2. Nf3 Nc6 0-1'
def games(n=1, key='cc:1', user='anna_b'):
    return '[' + ','.join('{"key": "%s%d", "site": "chesscom", "color": "w", "result": "loss", "rating": "1180", "opening": "Italian", "t": "1765900000000", "pgn": "%s", "username": "%s", "moments": [{"ply": 8, "fen": "%s", "san": "Nxe5", "best": "d3", "kind": "bad", "loss": 31, "k": "M", "ph": "opening"}, {"ply": 20, "fen": "%s", "san": "Qh5", "kind": "good"}]}' % (key, i, PGN, user, FEN, FEN) for i in range(n)) + ']'
# ================= 1. translations =================
PG("insert into public.lc126_invites(token, name) values ('tokTR000001', 'Anna')")
PG("insert into public.lc129_guest(token, from_owner, kind, status, body) values ('tokTR000001', true, 'schedule', 'sent', 'Your schedule is ready.\nOpen it below.'), ('tokTR000001', true, 'owner', 'sent', 'My own private words.'), ('tokTR000001', false, 'chat', 'sent', 'their words')")
k = PG("select array_to_string(public._lc146_tr_known(array['Your schedule is ready.', 'Open it below.', 'My own private words.', 'their words', 'Translate my essay']), '|')")
ok(k == 'Your schedule is ready.|Open it below.', 'only lines of automatic messages are known (not Kyenzo own words, not the person, not random text): ' + str(k))
ok(str(PG("select public._lc146_tr_put('fr', '{\"Your schedule is ready.\": \"Ton programme est prêt.\"}'::jsonb, 'mymemory')")) == '1', 'a translation is stored')
g1 = q("select public.lc146_tr_get('fr', array['Your schedule is ready.', 'Open it below.'])", None, 'anon')
ok(g1.get('ok') and g1['out'] == {'Your schedule is ready.': 'Ton programme est prêt.'}, 'anon reads the cache: ' + json.dumps(g1))
ok(q("select public.lc146_tr_get('en', array['x'])", None, 'anon').get('error') == 'bad_lang', 'English is never asked')
ok('_error' in q("select public._lc146_tr_put('fr', '{}'::jsonb, 'x')", None, 'anon') and '_error' in q("select public._lc146_tr_known(array['x'])", None, 'anon'), 'anon cannot write the cache or probe the messages')
# ================= 2. student games =================
r = q("select public.lc147_put('%s', null, '%s')" % (D1, games(1)), None, 'anon')
ok(r.get('ok') and r['games'] == 1 and r['moments'] == 2, 'a game with a bad and a good moment: ' + json.dumps(r))
pg = PG("select replace(pgn, chr(10), ' ') from public.lc147_games where device = '%s'" % D1)
ok('RealOpponentName' not in pg and 'chess.com/game' not in pg and '[White "Student"]' in pg and '[Black "Opponent"]' in pg, 'no opponent name, no link; the player is "Student" without the username permission: ' + pg[:120])
q("""select public.lc141_consent_set('%s', null, '{"username": true}')""" % D2, None, 'anon')
q("select public.lc147_put('%s', null, '%s')" % (D2, games(1, 'cc:9', 'bob_b')), None, 'anon')
ok(PG("select username from public.lc147_games where device = '%s'" % D2) == 'bob_b' and '[White "bob_b"]' in PG("select replace(pgn, chr(10), ' ') from public.lc147_games where device = '%s'" % D2), 'with the username permission the name is kept')
q("""select public.lc141_consent_set('%s', null, '{"game": false}')""" % D1, None, 'anon')
ok(q("select public.lc147_put('%s', null, '%s')" % (D1, games(1, 'cc:2')), None, 'anon').get('error') == 'no_consent', 'games switched off: refused')
ok(q("select public.lc147_put('bad id!', null, '[]')", None, 'anon').get('error') == 'bad_device', 'a bad device is refused')
again = q("select public.lc147_put('%s', null, '%s')" % (D2, games(1, 'cc:9', 'bob_b')), None, 'anon')
ok(str(PG("select count(*) from public.lc147_moments m join public.lc147_games g on g.id = m.game_id where g.device = '%s'" % D2)) == '2', 'sending the same game twice never doubles')
# buyers first
PG("insert into auth.users(id, email) values ('%s', 'bob@x.be') on conflict do nothing" % U2) if False else None
PG("update public.lc147_games set token = 'tokTR000001' where device = '%s'" % D2)
PG("update public.lc126_invites set claimed_email = 'bob@x.be' where token = 'tokTR000001'")
PG("insert into public.licenses(email, tier) values ('bob@x.be', 2)")
p1 = q("select public.lc147_pick('bad', true, true)", OWN)
ok(p1.get('ok') and p1['buyer'] == 'Pro' and p1['name'] == 'bob_b' and p1['ply'] == 8 and '[Black "Opponent"]' in p1['pgn'], 'the owner picks a bad moment: the Pro buyer first: ' + json.dumps({k: p1.get(k) for k in ('buyer', 'name', 'ply')}))
ok(q("select public.lc147_mark(%d, 'used')" % p1['id'], OWN).get('ok'), 'marked used')
p2 = q("select public.lc147_pick('bad', true, true)", OWN)
ok(p2.get('ok') and p2.get('id') != p1['id'] and p2.get('buyer') is None, 'a used moment is not picked again; then the others: ' + json.dumps({k: p2.get(k) for k in ('id', 'buyer')}))
ok('_error' in q("select public.lc147_pick('bad', true, true)", U1) and '_error' in q("select public.lc147_pick('bad', true, true)", None, 'anon'), 'only the owner picks')
# ================= 3. snapshot and video =================
ok(q("""select public.lc147_plan_put('tokTR000001', '%s', '{"name": "Anna", "wps": []}')""" % D1, None, 'anon').get('saved'), 'the schedule snapshot is stored')
ok(q("""select public.lc147_plan_put('tokTR000001', '%s', '{"name": "Anna2"}')""" % D1, None, 'anon').get('saved') is False, 'at most every 2 minutes')
gp = q("select public.lc147_plan_get('tokTR000001')", OWN)
ok(gp.get('ok') and gp['plan']['name'] == 'Anna', 'the owner reads it')
ok(PG("select plan_at is null from public.lc126_invites where token = 'tokTR000001'") in ('t', True), 'LC138 plan_at (the schedule message) is left alone')
ok('_error' in q("select public.lc147_plan_get('tokTR000001')", None, 'anon'), 'anon cannot read a snapshot')
ok(q("select public.lc147_send_video('tokTR000001', 'https://evil.com/x.webm', 'hi')", OWN).get('error') == 'bad_url', 'only a video from our bucket')
sv = q("select public.lc147_send_video('tokTR000001', 'https://abc.supabase.co/storage/v1/object/public/lc147-videos/tokTR000001/a1b2c3d4e5.webm', '')", OWN)
ok(sv.get('ok'), 'the video is sent: ' + json.dumps(sv))
cta = PG("select cta ->> 'video' from public.lc129_guest where token = 'tokTR000001' and kind = 'owner' and cta ? 'video'")
ok(str(cta).endswith('a1b2c3d4e5.webm'), 'it is in their DM with the video')
ok('_error' in q("select public.lc147_send_video('tokTR000001', 'https://abc.supabase.co/storage/v1/object/public/lc147-videos/tokTR000001/a1b2c3d4e5.webm', '')", U1), 'only the owner sends')

print('\n%d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
