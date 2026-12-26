#!/usr/bin/env python3
"""PostgreSQL test for sql/20261219300000_lc153_community_tiers_moderation.sql (LC153, 9.118.0), on the real LC65 + LC68 community SQL.
The four channels; rights per plan (free reads, the owner switch for replies in General, book posts and replies, Pro / VIP polls);
badges and "Kyenzo answered"; polls; reports (unique reporters, the threshold, a separate one for Pro / VIP, the restriction blocks
posts, replies and direct messages); the Mod Queue and its three actions; the owner list of questions (VIP first); the settings; the
members list; no grants on the originals; the file runs twice and wraps again after an LC68 re-run. Run: python3 tests/lc153_sql.test.py."""
import os, subprocess, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = lambda f: open(os.path.join(ROOT, 'sql', f)).read()
DB = 'lc153'
OWN, PRO, VIP, BOOK, FREE, TRIAL, FREE2, FREE3, FREE4 = ('00000000-0000-0000-0000-0000000000%02d' % i for i in (1, 2, 3, 4, 5, 6, 7, 8, 9))
SETUP = """
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin; end if;
end $$;
create schema if not exists auth;
create table auth.users(id uuid primary key, email text, created_at timestamptz default now() - interval '30 days', raw_user_meta_data jsonb);
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
create or replace function public._lc26_email() returns text language sql stable as $$ select lower(coalesce(current_setting('test.email',true),'')) $$;
create or replace function public._lc_require_admin() returns void language plpgsql as $$ begin if coalesce(current_setting('test.admin',true),'0')<>'1' then raise exception 'not_admin'; end if; end $$;
create or replace function public._lc72_owner_email() returns text language sql stable as $$ select 'lanckrietchess@gmail.com'::text $$;
grant usage on schema public, auth to anon, authenticated;
grant execute on function auth.uid(), public._lc26_email(), public._lc_require_admin() to anon, authenticated;
create table public.admin_users(user_id uuid primary key);
create table public.licenses(id serial primary key, email text, source text, tier smallint, lifetime boolean default false, is_lifetime boolean default false,
  expires_at timestamptz, flags jsonb default '{}'::jsonb, status text default 'active', revoked boolean default false);
create table public.lc70_grants(email text, item_id text, source text, created_at timestamptz default now(), primary key (email, item_id));
create table public.lc97_member_state(email text primary key, sub_status text not null default 'free');
create or replace function public._lc97_refresh(p_email text) returns public.lc97_member_state language plpgsql as $$
declare s public.lc97_member_state; begin select * into s from public.lc97_member_state where email = lower(p_email);
  if not found then s.email := p_email; s.sub_status := 'free'; end if; update public.lc97_member_state set sub_status = sub_status where email = lower(p_email); return s; end $$;
create or replace function public._lc70_tier(p_email text) returns integer language plpgsql security definer set search_path to 'public' as $f$
declare v int := 0;
begin
  if coalesce(p_email,'') = '' or to_regclass('public.licenses') is null then return 0; end if;
  execute 'select coalesce(max(tier),0)::int from public.licenses where lower(email) = $1 and status = ''active'' and coalesce(revoked,false) = false
             and (coalesce(lifetime,false) or coalesce(is_lifetime,false) or expires_at > now())' into v using p_email;
  return coalesce(v,0);
exception when others then return 0;
end $f$;
create table public.lc59_links(user_id uuid, email text, site text, uname text, start_rating int, last_rating int, peak_rating int, primary key (user_id, site));
create table public.lc149_friends(a uuid, b uuid, requester uuid, status text, via text, created_at timestamptz default now(), updated_at timestamptz default now(), primary key (a, b));
create table public.lc149_friend_prefs(uid uuid primary key, allow boolean);
insert into auth.users(id, email) values
  ('%s','lanckrietchess@gmail.com'), ('%s','pro@x.be'), ('%s','vip@x.be'), ('%s','book@x.be'), ('%s','free@x.be'), ('%s','trial@x.be'), ('%s','f2@x.be'), ('%s','f3@x.be'), ('%s','f4@x.be');
insert into public.licenses(email, tier, expires_at) values ('pro@x.be', 2, now() + interval '300 days'), ('vip@x.be', 3, now() + interval '300 days'),
  ('trial@x.be', 2, now() + interval '5 days'), ('free@x.be', 2, now() - interval '1 day');
insert into public.lc70_grants(email, item_id, source) values ('book@x.be', 'blueprint-2000', 'payment_link');
insert into public.lc97_member_state(email, sub_status) values ('trial@x.be', 'trialing');
insert into public.lc59_links(user_id, site, uname, start_rating, last_rating) values ('%s', 'chesscom', 'pp', 1300, 1420);
""" % (OWN, PRO, VIP, BOOK, FREE, TRIAL, FREE2, FREE3, FREE4, PRO)
def psql(args, text): return subprocess.run(['su', 'postgres', '-c', 'psql ' + args], input=text, capture_output=True, text=True)
subprocess.run(['pg_ctlcluster', '16', 'main', 'start'], capture_output=True)
psql('-q -c "drop database if exists %s" -c "create database %s"' % (DB, DB), '')
_z = S('20261113100000_lc72_lc73_launch_funnels.sql'); LC73 = _z[_z.index('-- ============ LC73.3 chat requests'):_z.index('create or replace function public.lc73_dm_requests()')]   # the message requests, as live
def apply(name, text):
    r = psql('-q -d %s -v ON_ERROR_STOP=1' % DB, text); assert r.returncode == 0, name + ': ' + r.stderr
for name, text in (('setup', SETUP), ('lc65', S('20261108120000_lc65_community.sql')), ('lc68', S('20261110100000_lc68_lc69_community2_landing.sql')), ('lc73 messages', LC73),
                   ('lc153', S('20261219300000_lc153_community_tiers_moderation.sql')), ('lc153 again', S('20261219300000_lc153_community_tiers_moderation.sql'))):
    apply(name, text)
P = 0; F = 0
def ok(c, m):
    global P, F
    c = bool(c); P += c; F += (not c); print(('PASS ' if c else 'FAIL ') + m)
EMAIL = {OWN: 'lanckrietchess@gmail.com', PRO: 'pro@x.be', VIP: 'vip@x.be', BOOK: 'book@x.be', FREE: 'free@x.be', TRIAL: 'trial@x.be', FREE2: 'f2@x.be', FREE3: 'f3@x.be', FREE4: 'f4@x.be'}
def q(sql, uid=None, role='authenticated'):
    pre = "set role %s; select set_config('test.email','%s',false), set_config('test.admin','%s',false), set_config('test.uid','%s',false);\n" % (
        role, EMAIL.get(uid, ''), '1' if uid == OWN else '0', uid or '')
    r = psql('-q -t -A -d ' + DB, pre + 'select ' + sql + ';')
    lines = [l for l in r.stdout.strip().splitlines() if l.strip() and not l.startswith('|')]
    try: return json.loads(lines[-1])
    except Exception: return {'_error': (r.stderr.strip() or r.stdout.strip())[:300]}
def PG(sql):
    r = psql('-q -t -A -d ' + DB, sql); return (r.stdout.strip().splitlines() or [''])[-1].strip()
A = lambda d: "'%s'::jsonb" % json.dumps(d).replace("'", "''")

PG("insert into public.lc65_members(user_id, name) values ('%s', 'Petra'), ('%s', 'Vic'), ('%s', 'Bert'), ('%s', 'Fred'), ('%s', 'Kyenzo') on conflict do nothing" % (PRO, VIP, BOOK, FREE, OWN))
NAMES = {PRO: 'Petra', VIP: 'Vic', BOOK: 'Bert', FREE: 'Fred', OWN: 'Kyenzo'}
def post(uid, ch, title, body='Body', **k): return q('public.lc65_c39_post(%s)' % A(dict({'community': 'main', 'category': ch, 'title': title, 'body': body, 'name': NAMES.get(uid, '')}, **k)), uid)

# ================= channels and tiers =================
cats = PG("select string_agg(slug, ',' order by sort) from public.lc68_categories")
ok(cats == 'general,milestones,blunders,brilliant', 'four fixed channels in this order: %s' % cats)
tiers = {k: q('public.lc153_me()', u).get('tier') for k, u in (('own', OWN), ('pro', PRO), ('vip', VIP), ('book', BOOK), ('free', FREE), ('trial', TRIAL))}
ok(tiers == {'own': 'admin', 'pro': 'pro', 'vip': 'vip', 'book': 'book', 'free': 'free', 'trial': 'pro'}, 'tiers: owner admin, VIP, Pro (the trial too), book, free (an expired licence is free): %s' % tiers)
me = q('public.lc153_me()', VIP)
ok(me.get('badge') == 'vip' and me['cfg']['start_screen'] == 'community' and me['cfg']['allow_free_replies_general'] is False and me['stats']['members'] == 3, 'lc153_me: badge, flags, Pro + VIP members: %s' % me.get('cfg'))
ok(q('public.lc153_me()', None).get('error') == 'auth', 'lc153_me needs a sign-in')

# ================= posting =================
ok(post(FREE, 'general', 'Hi all').get('reason') == 'read_only', 'free: no new threads')
G = post(BOOK, 'general', 'Hello from a reader'); ok(G.get('ok'), 'book: a thread in General')
B = post(PRO, 'blunders', 'Why did I lose?'); ok(B.get('ok'), 'Pro: a question in Blunders & Questions')
V = post(VIP, 'blunders', 'VIP question'); ok(V.get('ok'), 'VIP posts')
M = post(BOOK, 'milestones', 'New peak: 1500'); ok(M.get('ok'), 'book: Wins & Milestones')
ok(post(BOOK, 'brilliant', 'Nxf7!').get('ok'), 'book: Brilliant Moves')
ok(post(FREE, 'brilliant', 'x').get('reason') == 'read_only', 'free cannot post in Brilliant Moves either')
r = q('public.lc65_c39_feed(%s)' % A({'community': 'main'}), FREE)
ok(r.get('ok') and len(r['posts']) == 5 and r.get('tier') == 'free', 'free reads every channel: %d posts' % len(r.get('posts', [])))
bd = {p['title']: p['badge'] for p in r['posts']}
ok(bd['Why did I lose?'] == 'pro' and bd['VIP question'] == 'vip' and bd['Hello from a reader'] == 'book', 'badges: %s' % bd)
r = q('public.lc65_c39_feed(%s)' % A({'community': 'main', 'category': 'blunders'}), FREE)
ok(sorted(p['title'] for p in r['posts']) == ['VIP question', 'Why did I lose?'], 'a channel shows its own posts')

# ================= replies, likes, the free switch =================
ok(q('public.lc65_c39_comment(%s)' % A({'post': G['id'], 'body': 'Hey'}), FREE).get('reason') == 'read_only', 'free cannot reply (switch off)')
ok(q('public.lc65_c39_like(%s)' % A({'kind': 'p', 'ref': G['id']}), FREE).get('reason') == 'read_only', 'free cannot like')
ok(q('public.lc68_vote(%s, 1)' % G['id'], FREE).get('error') == 'read_only', 'free cannot vote')
ok(q('public.lc65_c39_comment(%s)' % A({'post': B['id'], 'body': 'Same'}), BOOK).get('ok'), 'book replies')
ok(q('public.lc65_c39_like(%s)' % A({'kind': 'p', 'ref': B['id']}), BOOK).get('ok'), 'book likes')
ok(q("public.lc153_cfg_save('{\"allow_free_replies_general\": true}')", OWN).get('ok'), 'the owner switches on free replies in General')
ok(q('public.lc65_c39_comment(%s)' % A({'post': G['id'], 'body': 'Hey'}), FREE).get('ok'), 'free now replies in General')
ok(q('public.lc65_c39_comment(%s)' % A({'post': B['id'], 'body': 'Hey'}), FREE).get('reason') == 'read_only', 'but not in Blunders & Questions')
ok(post(FREE, 'general', 'Hi all').get('reason') == 'read_only', 'and still no new thread')
q("public.lc153_cfg_save('{\"book_channels\": [\"general\", \"milestones\"]}')", OWN)
ok(post(BOOK, 'brilliant', 'x').get('reason') == 'needs_pro' and post(BOOK, 'general', 'ok').get('ok'), 'the owner limits the book to some channels')
q("public.lc153_cfg_save('{\"book_channels\": [\"general\", \"milestones\", \"blunders\", \"brilliant\"]}')", OWN)

# ================= polls =================
PL = post(PRO, 'general', 'Which opening next?')
ok(q("public.lc153_poll_set(%s, '[\"Caro\", \"Colle\", \" \"]')" % PL['id'], PRO).get('ok'), 'Pro adds a poll to his General post (empty options dropped)')
ok(q("public.lc153_poll_set(%s, '[\"a\", \"b\"]')" % G['id'], BOOK).get('error') == 'needs_pro', 'book cannot add a poll')
ok(q("public.lc153_poll_set(%s, '[\"a\", \"b\"]')" % B['id'], PRO).get('error') == 'general_only', 'polls only in General')
ok(q("public.lc153_poll_set(%s, '[\"a\", \"b\"]')" % G['id'], PRO).get('error') == 'not_yours', 'only on your own post')
r = q('public.lc153_poll_vote(%s, 1)' % PL['id'], BOOK)
ok(r.get('poll', {}).get('counts') == [0, 1], 'book votes: %s' % r)
ok(q('public.lc153_poll_vote(%s, 0)' % PL['id'], FREE).get('error') == 'read_only', 'free cannot vote')
f = [x for x in q('public.lc65_c39_feed(%s)' % A({'community': 'main', 'category': 'general'}), BOOK)['posts'] if x['id'] == PL['id']][0]
ok(f['poll']['options'] == ['Caro', 'Colle'] and f['poll']['my'] == 1, 'the feed carries the poll and my vote')

# ================= Kyenzo =================
ok(q('public.lc65_c39_comment(%s)' % A({'post': B['id'], 'body': 'Play c5.', 'name': 'Kyenzo'}), OWN).get('ok'), 'Kyenzo answers')
r = q('public.lc65_c39_post_get(%s)' % A({'id': B['id']}), FREE)
ok(r.get('ok') and r['post']['kyenzo'] and [c for c in r['comments'] if c['coach']][0]['badge'] == 'coach', 'free reads the thread: Kyenzo answered, his comment marked')
u = q('public.lc153_unanswered()', OWN)
ok([p['title'] for p in u['posts']] == ['VIP question'], 'the owner list: the open question in Blunders & Questions: %s' % [p['title'] for p in u.get('posts', [])])
post(PRO, 'blunders', 'Second Pro question')
ok([p['badge'] for p in q('public.lc153_unanswered()', OWN)['posts']] == ['vip', 'pro'], 'VIP first in that list')
ok('_error' in q('public.lc153_unanswered()', VIP), 'a member cannot read it')

# ================= reports and the restriction =================
T = post(BOOK, 'general', 'Buy my course at spam.example')
r = q("public.lc153_report('p', %s, 'spam', '')" % T['id'], FREE)
ok(r.get('locked') is False, 'report 1: no lock yet: %s' % r)
ok(q("public.lc153_report('p', %s, 'spam', 'again')" % T['id'], FREE).get('already'), 'the same person twice counts once')
ok(q("public.lc153_report('p', %s, 'nonsense', '')" % T['id'], FREE2).get('error') == 'bad_reason', 'only the four reasons')
ok(q("public.lc153_report('p', %s, 'offtopic', '')" % T['id'], FREE2).get('locked') is False, 'report 2: no lock yet')
ok(q("public.lc153_report('p', %s, 'spam', '')" % T['id'], BOOK).get('error') == 'own', 'nobody reports himself')
ok(q("public.lc153_report('p', %s, 'abuse', '<b>bad</b>')" % T['id'], FREE3).get('locked') is True, 'report 3 by a third person: the restriction starts')
ok(post(BOOK, 'general', 'Me again').get('reason') == 'restricted', 'restricted: no new thread')
ok(q('public.lc65_c39_comment(%s)' % A({'post': B['id'], 'body': 'x'}), BOOK).get('reason') == 'restricted', 'restricted: no reply')
ok(q('public.lc65_c46_dm_send(%s)' % A({'to': PRO, 'body': 'hi'}), BOOK).get('reason') == 'restricted', 'restricted: no direct message')
ok(q('public.lc153_me()', BOOK).get('until'), 'lc153_me says until when')
mq = q('public.lc153_modqueue()', OWN)
it = [x for x in mq['items'] if x['ref'] == T['id']][0]
ok(it['locked'] and it['reporters'] == 3 and set(it['reasons']) == {'spam', 'offtopic', 'abuse'} and it['author'] == 'Bert' and it['badge'] == 'book' and 'spam.example' in it['body'] and it['channel'] == 'general', 'the Mod Queue item: %s' % {k: it[k] for k in ('locked', 'reporters', 'reasons', 'channel')})
ok('<' not in json.dumps(it['notes']) and it['notes'], 'notes kept, without angle brackets: %s' % it['notes'])
ok(q('public.lc153_me()', OWN).get('modqueue') == 1, 'lc153_me gives the owner the queue size')
ok('_error' in q('public.lc153_modqueue()', PRO), 'a member cannot read the queue')
ok(q("public.lc153_mod_action('p', %s, 'approve')" % T['id'], OWN).get('locked') is False, 'Approve & Lift Lock: the lock ends')
ok(post(BOOK, 'general', 'Thanks').get('ok'), 'the author posts again')
ok(PG("select deleted::text from public.lc65_posts where id = %s" % T['id']) == 'false', 'approve keeps the content')
ok(not [x for x in q('public.lc153_modqueue()', OWN)['items'] if x['ref'] == T['id']], 'the item left the queue')
# Keep Restricted
X = post(PRO, 'general', 'Toxic words')
q("public.lc153_cfg_save('{\"report_threshold_paid\": 2}')", OWN)
q("public.lc153_report('p', %s, 'toxic', '')" % X['id'], FREE)
ok(q("public.lc153_report('p', %s, 'toxic', '')" % X['id'], FREE2).get('locked') is True, 'a separate threshold for Pro / VIP: 2 here')
ok(q("public.lc153_mod_action('p', %s, 'keep')" % X['id'], OWN).get('locked') is True, 'Keep Restricted: still locked')
ok(PG("select deleted::text from public.lc65_posts where id = %s" % X['id']) == 'true', 'Keep Restricted hides the reported post')
x = PG("select (until > now() + interval '6 days')::text || status from public.lc153_locks where uid = '%s'" % PRO)
ok(x == 'truekept', 'and the lock runs keep_days (7): %s' % x)
# Dismiss below the threshold
C = q('public.lc65_c39_comment(%s)' % A({'post': G['id'], 'body': 'A fine comment', 'name': 'Vic'}), VIP)
cid = PG("select max(id) from public.lc65_comments where user_id = '%s'" % VIP)
ok(q("public.lc153_report('c', %s, 'offtopic', '')" % cid, FREE).get('ok'), 'a comment can be reported')
ok(q("public.lc153_mod_action('c', %s, 'dismiss')" % cid, OWN).get('status') == 'dismissed', 'Dismiss Reports')
ok(PG("select status from public.lc153_reports where kind = 'c' and ref = %s" % cid) == 'dismissed', 'the report is closed as dismissed')
ok('_error' in q("public.lc153_mod_action('p', %s, 'approve')" % X['id'], PRO), 'a member cannot act')

# ================= settings =================
ok(q("public.lc153_cfg_save('{\"start_screen\": \"sideways\"}')", OWN).get('error') == 'bad_input', 'a bad start screen is refused')
ok(q("public.lc153_cfg_save('{\"start_screen\": \"home\", \"report_threshold\": 99}')", OWN).get('ok') and q('public.lc153_me()', OWN)['cfg']['report_threshold'] == 50, 'numbers are kept in range')
ok(q('public.lc153_me()', FREE)['cfg']['start_screen'] == 'home', 'the start screen flag reaches the app')
ok('_error' in q("public.lc153_cfg_save('{}')", PRO), 'a member cannot change the settings')

# ================= members, teaser =================
m = q("public.lc153_members('', true)", FREE)
names = [x['name'] for x in m.get('members', [])]
ok(m.get('ok') and 'Fred' not in names and names[0] == 'Kyenzo' and names[1] == 'Vic', 'serious improvers only: Kyenzo, then VIP first: %s' % names)
PG("insert into public.lc149_friends(a, b, requester, status) values (least('%s'::uuid, '%s'::uuid), greatest('%s'::uuid, '%s'::uuid), '%s', 'pending')" % (FREE, VIP, FREE, VIP, FREE))
ok([x for x in q("public.lc153_members('', false)", FREE)['members'] if x['name'] == 'Vic'][0]['friend'] == 'sent', 'the friend status')
ok([x for x in q("public.lc153_members('Pet', false)", FREE)['members']][0]['rating'] == 1420, 'search and the rating')
t = q('public.lc153_teaser()', None, 'anon')
ok(t.get('ok') and t['stats']['answered_7d'] == 1 and 'questions' not in t, 'the guest teaser: numbers, no member posts: %s' % t['stats'])

# ================= grants and the re-run guard =================
g = PG("select count(*) from information_schema.routine_privileges where routine_name like '\\_lc153\\_o\\_%' and grantee in ('anon','authenticated','PUBLIC')")
ok(g in ('0', 0), 'the renamed originals have no grants: %s' % g)
ok('_error' in q('public._lc153_o_c39_post(%s)' % A({'category': 'general', 'title': 'x', 'body': 'y'}), FREE), 'a member cannot call an original around the guard')
ok('_error' in q("public._lc153_tier('%s')" % PRO, FREE), 'a member cannot call the helpers')
apply('lc68 re-run', S('20261110100000_lc68_lc69_community2_landing.sql'))
ok(q('public.lc68_vote(%s, 1)' % G['id'], FREE).get('ok'), 'proof the risk is real: after an LC68 re-run a free member votes again')
apply('lc153 after lc68', S('20261219300000_lc153_community_tiers_moderation.sql'))
ok(q('public.lc68_vote(%s, 1)' % G['id'], FREE).get('error') == 'read_only', 'running LC153 again guards it again')
ok(PG("select string_agg(slug, ',' order by sort) from public.lc68_categories") == 'general,milestones,blunders,brilliant', 'still the four channels')

# ================= friends first, then private messages (LC187, 9.134.0) =================
_w = S('20270101100000_lc187_free_lessons.sql'); FF = _w[_w.index('-- ================= 7. a private message is for friends'):_w.index('-- ================= 8. the result of his best friend')]
apply('friends first', FF); apply('friends first again', FF)
PG("truncate public.lc65_dms; truncate public.lc73_dm_ok; truncate public.lc149_friends; truncate public.lc153_locks")
dm = lambda frm, to, body='Hello there': q('public.lc65_c46_dm_send(%s)' % A({'to': to, 'body': body}), frm)
get = lambda me, w: q('public.lc65_c46_dm_get(%s)' % A({'with': w}), me)
FR = lambda x, y, st: PG("insert into public.lc149_friends(a, b, requester, status) values (least('%s'::uuid, '%s'::uuid), greatest('%s'::uuid, '%s'::uuid), '%s', '%s') on conflict (a, b) do update set status = excluded.status" % (x, y, x, y, x, st))
ok(dm(FREE, PRO).get('reason') == 'friends_first' and PG('select count(*) from public.lc65_dms') == '0', 'somebody you do not know gets no message, and nothing is kept: %s' % dm(FREE, PRO))
FR(FREE, PRO, 'pending'); ok(dm(FREE, PRO).get('reason') == 'friends_first' and dm(PRO, FREE).get('reason') == 'friends_first', 'a request that waits is not a friend yet')
FR(FREE, PRO, 'accepted'); r = dm(FREE, PRO); m = get(PRO, FREE)
ok(r.get('ok') and not r.get('request') and len(m.get('msgs', [])) == 1 and dm(PRO, FREE, 'Hi').get('ok') and len(get(FREE, PRO)['msgs']) == 2, 'friends write to each other at once, without a second yes: %s %s' % (r, m))
r = dm(FREE, OWN); ok(r.get('ok') and dm(OWN, FREE, 'Welcome').get('ok'), 'anybody can write to Kyenzo, and he to anybody: %s' % r)
PG("insert into public.lc65_dms(from_id, to_id, body) values ('%s', '%s', 'an older message')" % (VIP, FREE2))
ok(dm(FREE2, VIP).get('ok') and dm(FREE3, VIP).get('reason') == 'friends_first', 'who was written to first may answer, a third person may not')
ok(PG("select has_function_privilege('anon', 'public.lc65_c46_dm_send(jsonb)', 'execute')") == 'f', 'never without an account')
FR(FREE, PRO, 'declined'); PG("truncate public.lc65_dms"); ok(dm(FREE, PRO).get('reason') == 'friends_first', 'no longer friends: no new message')

print('\n%d passed, %d failed' % (P, F))
raise SystemExit(1 if F else 0)
