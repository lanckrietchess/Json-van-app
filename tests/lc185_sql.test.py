#!/usr/bin/env python3
"""PostgreSQL test for sql/20261230100000_lc185_name_first.sql (LC185, 9.131.0), on the real SQL chain of tests/lc138_sql.test.py
(lc122 ... lc138) plus lc142, lc176, lc180, lc183 and lc184.
Their chess name first, then the link to the app: a username is read from somebody's own words (EN / NL; never an everyday word, a rating, a
time control or a move); the script asks for it with the answer to what they tried and puts it in the personal link; a name they already gave
skips the question; no name = the link anyway. It follows the conversation itself, so messages of the 15-minute sync work the same as live
ones; ten silent days start a new conversation; after the link the script is silent; an outdated draft is set aside, a typed one stays.
A short link takes a name always, unless the owner switched it off. The report counts devices with and without a name in the link.
Run: python3 tests/lc185_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc138_sql.test.py')).read()
g = {'__file__': os.path.join(ROOT, 'tests', 'lc138_sql.test.py'), '__name__': 'lc185'}
exec(compile(src[:src.index('# ================= 1. the DM script')].replace("\"DB = 'lc138'\"", "\"DB = 'lc185'\"").replace("'__name__': 'lc138'", "'__name__': 'lc185'"), 'lc138-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, PART, U1, U2, WS, WSP = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'PART', 'U1', 'U2', 'WS', 'WSP'])
J = lambda o: json.dumps(o).replace("'", "''")
s = lambda t: t.replace("'", "''")

if not PG("select count(*) from pg_class where relname = 'lc73_links'"):
    apply('lc73 tables', """create table public.lc73_links (code text primary key, platform text not null default 'other', label text not null default '', dest text not null default '/', partner_email text not null default '', active boolean not null default true, created_at timestamptz not null default now());
create table public.lc73_hits (id bigserial primary key, day date not null default current_date, kind text not null, code text not null default '', utm_source text not null default '', device text not null default '', created_at timestamptz not null default now());
create unique index lc73_hits_once on public.lc73_hits (device, kind, day, code) where device <> '';
create table if not exists public.lc73_partners (email text primary key, name text not null default '', codes text[] not null default '{}', created_at timestamptz not null default now());""")
apply('lc109', S('20261127100000_lc109_short_link_fill.sql'))
PG("create table if not exists public.lc7_cfg (k text primary key, v jsonb)")
for f in ('20261213300000_lc142_search_path_fix.sql', '20261227100000_lc176_site.sql', '20261229110000_lc180_stop_word.sql', '20261229140000_lc183_take_back_and_forget.sql', '20261229150000_lc184_workspace_access.sql'): apply(f[15:20], S(f))
if not PG("select count(*) from pg_class where relname = 'lc94_funnel'"):
    apply('lc94 tables', "create table public.lc94_funnel (aid text not null, step text not null check (step <> 'link_name'), src text, t timestamptz not null default now(), primary key (aid, step)); create table if not exists public.lc94_excluded (aid text primary key);")
apply('lc185', S('20261230100000_lc185_name_first.sql')); apply('lc185 again', S('20261230100000_lc185_name_first.sql'))

# ================= 1. a username in their own words =================
def nm(t, h=''):
    r = PG("select public._lc185_name_in('%s', '%s')" % (s(t), h)); return (r['u'], r['site']) if isinstance(r, dict) and 'u' in r else None
yes = [('kyenzo123', 'kyenzo123', ''), ('@Bob-the-knight', 'Bob-the-knight', ''), ('annab', 'annab', ''), ('Annab!', 'Annab', ''),
  ('https://www.chess.com/member/annab', 'annab', 'chesscom'), ('its https://lichess.org/@/anna_b thanks', 'anna_b', 'lichess'), ('https://www.chess.com/nl/member/annab?ref=1', 'annab', 'chesscom'),
  ('annab on chess.com', 'annab', 'chesscom'), ('It\'s annab on lichess', 'annab', 'lichess'), ('chess.com: magnusfan', 'magnusfan', 'chesscom'), ('Lichess magnusfan', 'magnusfan', 'lichess'),
  ('my username is Bob_99, around 900', 'Bob_99', ''), ('username on chess.com is slowcooker', 'slowcooker', 'chesscom'), ('User name: slowcooker', 'slowcooker', ''),
  ('chessking99 (900 elo)', 'chessking99', ''), ('mine is xX_Slayer_Xx haha', 'xX_Slayer_Xx', ''), ('sure! its ChessLover', 'ChessLover', ''), ('sure, slowcooker', 'slowcooker', ''), ('yes thanks! slowcooker', 'slowcooker', ''), ('ja graag, jantje', 'jantje', ''), ('its slowcooker!', 'slowcooker', ''), ('I\'m slowcooker on lichess', 'slowcooker', 'lichess'), ('my account is slowcooker', 'slowcooker', ''),
  ('mijn gebruikersnaam is jantje', 'jantje', ''), ('het is jantje op chess.com', 'jantje', 'chesscom'), ('Okay thanks, 10+0 mostly. pawnstorm77', 'pawnstorm77', ''), ('chess com slowcooker', 'slowcooker', 'chesscom')]
bad = [(t, nm(t), (u, si)) for t, u, si in yes if nm(t) != (u, si)]
ok(not bad, '%d ways to say a username are read, with the site when they name it %s' % (len(yes), bad))
no = ['yes', 'ok', 'why do you need it?', 'I don\'t have one', 'idk', '1200', 'around 1200 rapid', 'I play 10min on chess.com', 'I only have lichess', 'chess.com', 'no', 'Nf3', 'I am good', 'I lost in 23 moves', 'thanks man!', 'my name is',
  'nee', 'geen idee', 'ik speel niet online', 'https://link.chess.com/friend/AbCd12', '', 'e4 e5', 'I play the 3-2-1 opening', 'What is it for', '2nd board of my club', '👍', '[attachment]', 'Alright', 'Suree', 'okayyy', 'Congrats bro', 'exactly', 'I\'m confused', 'it is amazing', 'my account activated', 'I am in many chess communities', 'I\'m still learning on chess.com', '1v1 me', 'LC-MENTOR-AB12-CD34', 'Ofccc', 'heyyyy', 'I lost my chess.com account', 'I forgot', 'don\'t remember', 'good question', 'sure thing', 'makes sense', 'can I send it later', 'private account', 'send me the link']
bad = [(t, nm(t)) for t in no if nm(t) is not None]
ok(not bad, '%d answers without a username give none %s' % (len(no), bad))
ok(nm('same as here', 'anna_ig') == ('anna_ig', '') and nm('same as here', 'anna.ig') is None and nm('the same name on lichess', 'anna_ig') == ('anna_ig', 'lichess'), '"the same as here" = their own handle, when that can be a username')

# ================= 2. the conversation, with messages of the sync (origin api) =================
N = [0]
def lead(handle, name, extra='', vals=''):
    N[0] += 1; i = '88888888-0000-0000-0000-0000000000%02d' % N[0]
    PG("insert into public.smm_leads(id, workspace_id, platform, handle, ext_user_id, display_name, source%s) values ('%s', '%s', 'instagram', '%s', 'x-%s', '%s', 'dm_sync'%s)" % (extra, i, WS, handle, handle, name, vals)); return i
def thread(l, rows, origin='api'):
    PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, at, origin, sent_by) values " + ', '.join("('%s', '%s', '%s', '%s', now() - interval '%d minutes', '%s', %s)" % (WS, l, d, s(b), m, origin, "'instagram'" if d == 'out' else 'null') for d, b, m in rows)); PG("select public._smm_rebuild('%s')" % l)
drafts = lambda l: PG("select coalesce(json_agg(json_build_object('kind', kind, 'body', body, 'reason', reason, 'status', status) order by created_at, status desc), '[]') from public.smm_drafts where lead_id = '%s'" % l)
pend = lambda l: [d for d in drafts(l) if d['status'] == 'pending']
run = lambda: PG("select public._smm_open_drafts('%s', 200) - 'style'" % WS)
sent = lambda l: PG("update public.smm_drafts set status = 'sent', done_at = now() where lead_id = '%s' and status = 'pending'" % l)
nxt = lambda l: PG("select public._lc185_next('%s')" % l)

A = lead('tom_ig', 'Tom')
thread(A, [('out', 'Hey, thanks for the follow. How is your chess going?', 300), ('in', 'Not bad, around 1100', 280)]); run()
ok(len(pend(A)) == 1 and pend(A)[0]['body'].startswith('Nice, that is a good level') and pend(A)[0]['reason'].startswith('Suggested reply (rating)'), 'their first answer: what holds you back from +200 Elo? ' + str(pend(A)))
sent(A); thread(A, [('out', 'Nice, that is a good level to build on. What is holding you back from gaining +200 Elo?', 260), ('in', 'I keep hanging pieces', 250)]); run()
ok(len(pend(A)) == 1 and pend(A)[0]['reason'] == 'Ask what they already tried', 'synced messages too go on to: what have you already tried? (before: the first question again) ' + str(pend(A)))
sent(A); thread(A, [('out', 'And what have you already tried to fix that?', 240), ('in', 'Mostly puzzles, like 50 a day', 200)]); run()
p = pend(A)
ok(len(p) == 1 and 'sacrifice your queen' in p[0]['body'] and p[0]['body'].rstrip().endswith('Lichess username?') and 'http' not in p[0]['body'] and p[0]['reason'] == 'Your answer to what they tried (puzzles) + ask their chess name',
   'his answer about puzzles, and the question for their username instead of the link ' + str(p))
ok(PG("select name_asked_at is not null and bridge_at is null and tried_method = 'puzzles' from public.smm_leads where id = '%s'" % A) and PG("select count(*) from public.lc126_invites where lead_id = '%s'" % A) == 0, 'no link made yet, the method is kept')
sent(A); thread(A, [('out', p[0]['body'], 190), ('in', 'sure! annab_77 on chess.com', 150)]); run()
p = pend(A)
ok(len(p) == 1 and '?u=annab_77&site=chesscom&src=inv&inv=' in p[0]['body'] and p[0]['body'].startswith('Got it, thanks!') and p[0]['reason'].startswith('Their chess name: annab_77 (Chess.com)'), 'the link with their name in it ' + str(p))
ok(PG("select chess_name || '|' || chess_site || '|' || (bridge_at is not null) from public.smm_leads where id = '%s'" % A) == 'annab_77|chesscom|true' and PG("select username || '|' || site from public.lc126_invites where lead_id = '%s'" % A) == 'annab_77|chesscom', 'the lead and his personal link know the name')
sent(A); thread(A, [('out', p[0]['body'], 140), ('in', 'wow nice, that was a cool review', 100)]); run(); run()
ok(pend(A) == [] and nxt(A) == {'step': 'none', 'why': 'link'}, 'after the link the script is silent (before: "What is holding you back" again after every message)')

B = lead('eva_ig', 'Eva')
thread(B, [('out', 'Hey, how is your chess going?', 90), ('in', 'meh', 85), ('out', 'What is keeping you from the next level?', 80), ('in', 'no idea honestly', 70)]); run()
ok(pend(B)[0]['reason'] == 'Ask what they already tried', '"no idea" is an answer, and his own words for the question count ' + str(pend(B)))
sent(B); thread(B, [('out', 'And what have you tried so far?', 60), ('in', 'No', 50)]); run()
ok('no bad habits' in pend(B)[0]['body'] and '(nothing) + ask their chess name' in pend(B)[0]['reason'], 'a plain "no" to that question = nothing tried yet ' + str(pend(B)))
sent(B); thread(B, [('out', pend(B)[0]['body'] if pend(B) else 'That is honest. What is your Chess.com or Lichess username?', 40), ('in', 'why do you need that?', 30)]); run()
p = pend(B)
ok(len(p) == 1 and p[0]['body'].startswith('No problem, I only need it to look up') and '/app.html?src=inv&inv=' in p[0]['body'] and p[0]['reason'].startswith('No chess name'), 'no name in the answer: why, and the link anyway ' + str(p))

C = lead('max_ig', 'Max')
thread(C, [('out', 'What is holding you back?', 90), ('in', 'openings I think, https://lichess.org/@/maxim', 85), ('out', 'What have you already tried?', 80), ('in', 'I watch gotham', 70)]); run()
p = pend(C)
ok(len(p) == 1 and 'u=maxim&site=lichess' in p[0]['body'] and 'free Game Review' in p[0]['body'] and '(videos) + the free Game Review link' in p[0]['reason'], 'a name they already gave: no question, the link at once ' + str(p))

D = lead('ian_ig', 'Ian')
thread(D, [('out', 'What is holding you back?', 90), ('in', 'time', 85), ('out', 'What have you tried?', 80), ('in', 'not interested, sorry', 70)]); run()
ok(pend(D) == [], 'a real no gets nothing')
E = lead('zed_ig', 'Zed')
thread(E, [('out', 'What is holding you back from +200?', 60 * 24 * 25), ('in', 'time', 60 * 24 * 25 - 5), ('out', 'Hey, long time! How is your chess going?', 60 * 30), ('in', 'pretty good', 60 * 28)])
ok(nxt(E)['step'] == 'follow', 'ten silent days: a new conversation, it starts with the first question ' + str(nxt(E)))
F = lead('own_ig', 'Own')
thread(F, [('out', 'yo! What is your chess.com name? I want to see your games', 50), ('in', 'slowcooker', 40)]); run()
ok('u=slowcooker&src=inv' in pend(F)[0]['body'] and 'site=' not in pend(F)[0]['body'], 'he asked for the name in his own words: the link with it, and no site when nobody said which ' + str(pend(F)))

# an outdated draft is set aside, a typed one stays
G = lead('pia_ig', 'Pia'); thread(G, [('out', 'Hey, how is your chess going?', 500)])
PG("insert into public.smm_drafts(workspace_id, lead_id, kind, body, reason, created_at) values ('%s', '%s', 'follow_up', 'Did you see my last message?', 'No reply', now() - interval '7 hours')" % (WS, G))
thread(G, [('in', 'hi! going ok', 20)]); run()
d = drafts(G); ok([x['status'] for x in d] == ['discarded', 'pending'] and d[0]['reason'] == 'No reply (they wrote again)' and d[1]['reason'].startswith('Suggested reply'), 'a draft from before their newest message is set aside and a fitting one is made ' + str(d))
H = lead('kim_ig', 'Kim'); thread(H, [('out', 'Hey, how is your chess going?', 500)])
PG("insert into public.smm_drafts(workspace_id, lead_id, kind, body, reason, created_at) values ('%s', '%s', 'reply', 'My own words', 'Written in the inbox', now() - interval '7 hours')" % (WS, H)); thread(H, [('in', 'hi!', 20)]); run()
ok([x['body'] for x in drafts(H)] == ['My own words'] and drafts(H)[0]['status'] == 'pending', 'what he typed himself stays, and nothing is written over it')
I = lead('joe_ig', 'Joe'); thread(I, [('out', 'Hey, how is your chess going?', 500), ('in', 'fine', 400)]); run()
PG("update public.smm_drafts set status = 'discarded', done_at = now() where lead_id = '%s'" % I); thread(I, [('out', 'Cool, which club?', 300), ('in', 'Ostend', 200)]); run()
ok(pend(I) == [], 'a first question he threw away does not come back in the same conversation')

# no answer to the question for the name: the follow-up of the step's own timer carries the link
Q1 = lead('sam_ig', 'Sam'); thread(Q1, [('out', 'What is holding you back?', 3000), ('in', 'time', 2990), ('out', 'And what have you tried?', 2980), ('in', 'courses', 2970), ('out', 'I hear that a lot. What is your Chess.com or Lichess username?', 2960)])
Q2 = lead('ben_ig', 'Ben'); thread(Q2, [('out', 'Hey, how is your chess going?', 2960)])
for l in (Q1, Q2): PG("insert into public.smm_drafts(workspace_id, lead_id, kind, body, reason) values ('%s', '%s', 'follow_up', 'Hey, just checking in!', 'No reply at step 2 (Current rating)')" % (WS, l))
PG('select public._lc185_drafts()'); PG('select public._lc185_drafts()')
ok(len(pend(Q1)) == 1 and pend(Q1)[0]['body'].startswith("No worries if you're busy") and '/app.html?src=inv&inv=' in pend(Q1)[0]['body'] and pend(Q1)[0]['kind'] == 'follow_up' and PG("select count(*) from public.lc126_invites where lead_id = '%s'" % Q1) == 1, 'silent after the question for the name: the follow-up has the link, once ' + str(pend(Q1)))
ok(pend(Q2)[0]['body'] == 'Hey, just checking in!', 'silent earlier in the conversation: the usual follow-up')

# live messages: at once, and the switches
K = lead('liv_ig', 'Liv'); live = lambda rows: thread(K, rows, 'live')
live([('out', 'What is holding you back?', 60), ('in', 'blunders', 55)]); ok(pend(K)[0]['kind'] == 'opener_reply' and pend(K)[0]['reason'] == 'Ask what they already tried', 'a live message gets the next step at once')
sent(K); live([('out', 'And what have you already tried to fix that?', 50)])
r = q("select public.smm_script_save('%s', '%s'::jsonb)" % (WS, J({'ask_on': False})), OWN); live([('in', 'puzzles', 45)])
ok(r.get('ok') and r['script']['ask_on'] is False and '/app.html?src=inv' in pend(K)[0]['body'] and 'free Game Review' in pend(K)[0]['body'], 'the question for the name can be switched off: the link at once, as before')
sv = lambda o, who=OWN: q("select public.smm_script_save('%s', '%s'::jsonb)" % (WS, J(o)), who)
ok(sv({'named': 'Here you go'}).get('error') == 'needs_link' and sv({'named': 'Here you go: {app_link}'}).get('ok') and sv({'ask': 'Your chess.com name, please?', 'ask_on': True})['script']['ask'] == 'Your chess.com name, please?'
   and sv({'ask': '', 'named': ''})['script']['ask'].startswith('Let me show you'), 'own texts, with the link in them; empty = the default again')
ok(sv({'ask': 'x' * 601}).get('error') == 'too_long' and sv({'ask': 'x'}, U1).get('error') == 'not_allowed', 'limits and rights')
ok(PG("select public._smm_open_drafts('%s', 20) - 'style'" % WSP).get('ok'), 'a partner’s workspace runs without the owner’s script')
# 9.132.0 (LC186): without a choice of his own the link is the end of the script, the question for the name is the choice next to it
q("select public.smm_script_save('%s', '%s'::jsonb)" % (WS, J({'ask_on': True})), OWN); apply('lc186', S('20261231110000_lc186_link_first.sql')); apply('lc186 again', S('20261231110000_lc186_link_first.sql'))
ok(PG("select public._lc138_script('%s') ->> 'ask_on'" % WS) in ('true', True), 'his own choice (ask the name first) stays')
PG("update public.smm_workspaces set settings = settings #- '{dm_script,ask_on}' where id = '%s'" % WS); z = PG("select public._lc138_script('%s')" % WS)
ok(z['ask_on'] is False and z['on'] is True and z['ask'].startswith('Let me show you') and '{app_link}' in z['named'], 'no choice saved: the link at once; every text is still there')
q("select public.smm_script_save('%s', '%s'::jsonb)" % (WS, J({'ask_on': True})), OWN)
PG("update public.smm_leads set last_in_at = now() where id = '%s'" % I); r = PG("select public._lc185_drafts()")
ok(r.get('ok') and any(x['ws'] == WS and 'error' not in x for x in r['done']), 'the job after each sync works ' + str(r)[:200])

# ================= 3. a short link takes a name =================
PG("insert into public.lc73_links(code, platform, label) values ('dm1', 'direct', 'Direct outreach 1'), ('offx', 'x', 'off'), ('onlyl', 'x', 'lichess') on conflict do nothing")
PG("update public.lc73_links set fill = 'chesscom', fill_on = false where code = 'offx'"); PG("update public.lc73_links set fill = 'lichess', fill_on = true where code = 'onlyl'")
op = lambda c, dv, n='', st='': q("select public.lc73_link_open('%s', '%s', '%s', '%s', null)" % (c, dv, n, st), None, 'anon')
hit = lambda c, dv: PG("select name || '|' || site from public.lc73_hits where code = '%s' and device = '%s'" % (c, dv))
r = op('dm1', 'w-a', 'annab'); ok(r.get('fill') == 'any' and hit('dm1', 'w-a') == 'annab|', 'a link that was never set up takes a name: ' + str(r))
op('dm1', 'w-a', 'annab', 'lichess'); ok(hit('dm1', 'w-a') == 'annab|lichess', 'the second call says which site it was')
ok(op('dm1', 'w-b').get('fill') == '' and hit('dm1', 'w-b') == '|', 'without a name it is the plain link it was')
ok(op('offx', 'w-c', 'annab').get('fill') == '' and hit('offx', 'w-c') == '|' and op('onlyl', 'w-d', 'annab').get('fill') == 'lichess' and hit('onlyl', 'w-d') == 'annab|lichess', 'switched off stays off, a set link keeps its site')

# ================= 4. the report and the rights =================
st = lambda a, *S_: [q("select public.lc94_step('%s', '%s', 'dm1')" % (a, x), None, 'anon') for x in S_]
st('device-01', 'link_name', 'dm_open', 'review_seen'); st('device-02', 'link_name', 'link_name', 'first_open'); st('device-03', 'dm_open', 'dm_claim', 'review_seen'); st('device-04', 'dm_open'); st('device-05', 'dm_open'); PG("insert into public.lc94_excluded(aid) values ('device-09')"); st('device-09', 'link_name', 'dm_open')
r = q("select public.lc185_report(30)", OWN)
ok(r.get('ok') and r['link'] == {'n': 2, 'seen': 1, 'plan': 0} and r['ask'] == {'n': 3, 'named': 1, 'seen': 1, 'plan': 0}, 'with a name in the link next to typing it in the app: ' + str(r))
ok('_error' in q("select public.lc185_report(30)", U1) and '_error' in q("select public.lc185_report(30)", None, 'anon'), 'only for the owner')
inner = ['_lc185_ok', '_lc185_looks', '_lc185_asked', '_lc185_since', '_lc185_quiet', '_lc185_name_in', '_lc185_known', '_lc185_next', '_lc185_draft', '_lc185_drafts', '_lc138_script', '_smm_open_drafts', '_smm_invite_auto', '_smm_tg_bridge', '_lc126_url', '_lc136_url']
free = lambda role: PG("select count(*) from pg_proc p where p.proname in (%s) and has_function_privilege('%s', p.oid, 'execute')" % (', '.join("'%s'" % x for x in inner), role))
ok(free('anon') == 0 and free('authenticated') == 0, 'nobody calls the inner functions')
print('lc185_sql: %d passed, %d failed' % (g['g']['P'], g['g']['F']))
raise SystemExit(1 if g['g']['F'] else 0)
