#!/usr/bin/env python3
"""PostgreSQL test for sql/20261208100000_lc126_funnel_dm_vault.sql (LC126 / LC128, 9.94.0).
Invites: only an editor of the owner workspace makes one, it carries the lead's DMs (and a pasted chat), the link holds the username;
opening it (anon) shows only the first name and username; claiming copies the conversation into the coach chat as imported messages,
links the lead, posts Kyenzo's hello with a cleaned board card once, and nobody else can claim it.
lc126_dm: the day rules (day 2 needs a mistake, at most one timed message a day, day 7 not for members), elo50 needs +50,
a challenge once per id, never to the owner, placeholders filled and cleaned.
Review Vault: titles public, the video only for access (bought, VIP, owner); the stripe helpers are not callable by members; refund revokes.
Churn: reasons checked, the report is admin only. Quick replies: editor only, cleaned.
Run: python3 tests/lc126_sql.test.py (needs a local PostgreSQL 16)."""
import os, subprocess, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SQL = open(os.path.join(ROOT, 'sql', '20261208100000_lc126_funnel_dm_vault.sql')).read()
DB = 'lc126'
U1, U2, U3, OWN = ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000a3',
                   '00000000-0000-0000-0000-0000000000ff')
WS, WS2, LEAD = '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333'
SETUP = """
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end $$;
create extension if not exists pgcrypto;
create schema if not exists auth;
create table auth.users(id uuid primary key, email text, created_at timestamptz default now());
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
create table public.admin_users(user_id uuid primary key);
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.admin_users where user_id = auth.uid()) $$;
create or replace function public._lc_require_admin() returns void language plpgsql security definer set search_path = public as $$ begin if not public.is_admin() then raise exception 'admin only'; end if; end $$;
grant usage on schema public, auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
-- lc72 (the real shapes)
create table public.lc72_threads (user_id uuid primary key, email text not null default '', name text not null default 'Member', last_at timestamptz not null default now(),
  last_body text not null default '', owner_unread int not null default 0, member_unread int not null default 0, priority boolean not null default false, priority_at timestamptz, created_at timestamptz not null default now());
create table public.lc72_msgs (id bigserial primary key, user_id uuid not null, from_owner boolean not null, kind text not null default 'chat' check (kind in ('chat','auto','priority')),
  body text not null, cta jsonb, created_at timestamptz not null default now());
create table public.lc72_auto (event text primary key check (event in ('welcome','trial','pro','vip','buyer')), enabled boolean not null default true, body text not null default '', cta_label text not null default '', cta_href text not null default '', updated_at timestamptz default now());
create table public.lc72_auto_log (user_id uuid not null, event text not null, sent_at timestamptz not null default now(), primary key (user_id, event));
create or replace function public._lc72_email() returns text language sql stable security definer set search_path = public as $$ select coalesce((select lower(email) from auth.users where id = auth.uid()), '') $$;
create or replace function public._lc72_uemail(p_uid uuid) returns text language sql stable security definer set search_path = public as $$ select coalesce((select lower(email) from auth.users where id = p_uid), '') $$;
create or replace function public._lc72_owner_email() returns text language sql stable as $$ select 'lanckrietchess@gmail.com'::text $$;
create or replace function public._lc72_admin() returns boolean language sql stable security definer set search_path = public as $$ select public.is_admin() $$;
create table public.tiers(email text primary key, tier int);
create or replace function public._lc72_tier(p_email text) returns int language sql stable security definer set search_path = public as $$ select coalesce((select tier from public.tiers where email = p_email), 0) $$;
create or replace function public._lc72_clean(p text, n int) returns text language sql immutable as $$ select left(btrim(regexp_replace(regexp_replace(coalesce(p,''), '[\\u0000-\\u001f<>]', ' ', 'g'), '\\s+', ' ', 'g')), n) $$;
create or replace function public._lc72_post(p_uid uuid, p_owner boolean, p_kind text, p_body text, p_cta jsonb, p_name text) returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.lc72_threads(user_id,email,name) values (p_uid, public._lc72_uemail(p_uid), coalesce(nullif(p_name,''),'Member')) on conflict (user_id) do nothing;
  insert into public.lc72_msgs(user_id,from_owner,kind,body,cta) values (p_uid,p_owner,p_kind,p_body,p_cta);
  update public.lc72_threads set last_at = now(), last_body = left(p_body,90), member_unread = case when p_owner then member_unread + 1 else member_unread end where user_id = p_uid;
end $$;
-- smm (the real columns that matter)
create table public.smm_workspaces (id uuid primary key, name text, kind text, settings jsonb not null default '{}');
create table public.smm_members (workspace_id uuid, user_id uuid, role text);
create table public.smm_leads (id uuid primary key, workspace_id uuid, platform text, handle text, display_name text, tags text[] default '{}', app_email text, updated_at timestamptz);
create table public.smm_messages (id bigserial primary key, workspace_id uuid, lead_id uuid, dir text, body text, at timestamptz default now());
create table public.smm_log (workspace_id uuid, kind text, lead_id uuid, detail text, meta jsonb);
create or replace function public._smm_can(p_ws uuid, p_need text) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (select 1 from public.smm_members where workspace_id = p_ws and user_id = auth.uid() and (p_need = 'viewer' or role in ('owner','editor'))) $$;
create or replace function public._smm_app_ok(p_ws uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.smm_workspaces where id = p_ws and kind = 'owner') $$;
create or replace function public._smm_log(p_ws uuid, p_kind text, p_lead uuid, p_detail text, p_meta jsonb) returns void language sql security definer set search_path = public as $$
  insert into public.smm_log values (p_ws, p_kind, p_lead, p_detail, p_meta) $$;
insert into auth.users(id, email, created_at) values ('%(U1)s','anna@x.be', now() - interval '30 hours'), ('%(U2)s','bob@x.be', now() - interval '7 days'), ('%(U3)s','vip@x.be', now() - interval '3 days'), ('%(OWN)s','lanckrietchess@gmail.com', now() - interval '90 days');
insert into public.admin_users values ('%(OWN)s');
insert into public.tiers values ('bob@x.be', 2), ('vip@x.be', 3);
insert into public.smm_workspaces values ('%(WS)s','Lanckriet Chess','owner','{}'), ('%(WS2)s','Club','partner','{}');
insert into public.smm_members values ('%(WS2)s','%(U2)s','owner');
insert into public.smm_leads values ('%(LEAD)s','%(WS)s','instagram','anna.chess','Anna B','{}',null,now());
insert into public.smm_messages(workspace_id, lead_id, dir, body, at) values ('%(WS)s','%(LEAD)s','in','REVIEW', now() - interval '2 hours'),
  ('%(WS)s','%(LEAD)s','out','Hey Anna! What is your Chess.com name?', now() - interval '110 minutes'), ('%(WS)s','%(LEAD)s','in','anna_b on chess.com', now() - interval '100 minutes');
""" % dict(U1=U1, U2=U2, U3=U3, OWN=OWN, WS=WS, WS2=WS2, LEAD=LEAD)
def psql(args, text): return subprocess.run(['su', 'postgres', '-c', 'psql ' + args], input=text, capture_output=True, text=True)
subprocess.run(['pg_ctlcluster', '16', 'main', 'start'], capture_output=True)
psql('-q -c "drop database if exists %s" -c "create database %s"' % (DB, DB), '')
for name, text in (('setup', SETUP), ('lc126', SQL), ('lc126 again', SQL)):
    r = psql('-q -d %s -v ON_ERROR_STOP=1' % DB, text); assert r.returncode == 0, name + ': ' + r.stderr
P = 0; F = 0
def ok(c, m):
    global P, F
    c = bool(c); P += c; F += (not c); print(('PASS ' if c else 'FAIL ') + m)
def q(sql, uid=None, role='authenticated'):
    pre = ("set role %s; select set_config('test.uid','%s',false);" % (role, uid or '')) if role != 'postgres' else ''
    r = psql('-q -t -A -d %s -v ON_ERROR_STOP=1' % DB, pre + sql)
    if r.returncode: return {'_error': r.stderr.strip()}
    out = [l for l in r.stdout.strip().split('\n') if l.strip() and l.strip() != 'SET' and l.strip() != (uid or '')]
    v = out[-1] if out else ''
    try: return json.loads(v)
    except Exception: return v
J = lambda o: json.dumps(o).replace("'", "''")
CARD = {'fen': 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'from': 'h5', 'to': 'f7', 'bfrom': 'd2', 'bto': 'd3', 'san': 'Qxf7+?', 'best': 'd3', 'no': 4, 'side': 'w',
        'title': 'Move 4 <b>', 'text': 'The queen can be taken.', 'evil': '<script>'}

# ---------- invites ----------
ok(q("select public.smm_invite_create('%s', null, '', 'anna_b', 'chesscom', 'Anna')" % WS2, U2).get('error') == 'owner_workspace_only', 'a partner workspace cannot make an app link')
ok(q("select public.smm_invite_create('%s', '%s', '', '', '', '')" % (WS, LEAD), U1).get('error') == 'not_allowed', 'a member who is not an editor cannot')
r = q("select public.smm_invite_create('%s', '%s', 'them: one more thing\nme: sure', 'https://www.chess.com/member/anna_b', '', '')" % (WS, LEAD), OWN)
ok(r.get('ok') and r['messages'] == 5 and r['username'] == 'anna_b' and r['site'] == 'chesscom' and 'u=anna_b&site=chesscom&src=inv&inv=' + r['token'] in r['url'], 'the owner makes it: 3 DMs + 2 pasted lines, the profile link read as a username, the link holds it: ' + str(r.get('url')))
TOK = r['token']
ok(q("select tags from public.smm_leads where id = '%s'" % LEAD, None, 'postgres') == '{invited}', 'the lead is tagged invited')
ok(q("select public.smm_invite_create('%s', null, '', 'bad name!', '', '')" % WS, OWN).get('error') == 'bad_username', 'a bad username is refused')
o = q("select public.lc126_invite_open('%s', 'dev-1')" % TOK, None, 'anon')
ok(o == {'ok': True, 'name': 'Anna', 'username': 'anna_b', 'site': 'chesscom', 'claimed': False, 'messages': 5}, 'opening (anon): first name, username, no conversation text: ' + json.dumps(o))
ok(q("select public.lc126_invite_open('nope-nope-nope', 'd')", None, 'anon').get('error') == 'unknown', 'an unknown token')
ok('_error' in q("select public.lc126_invite_claim('%s', null, null, '')" % TOK, None, 'anon'), 'anon cannot claim')
c = q("select public.lc126_invite_claim('%s', '%s'::jsonb, '%s'::jsonb, 'Anna')" % (TOK, J(CARD), J({'move': '4.Qxf7+', 'mistake': 'The queen hangs <script>'})), U1)
ok(c.get('ok') and c['imported'] == 5 and c['sent'], 'claim: 5 messages imported, the hello sent: ' + json.dumps(c))
msgs = q("select json_agg(json_build_object('k', kind, 'o', from_owner, 'b', body, 'c', cta) order by id) from public.lc72_msgs where user_id = '%s'" % U1, None, 'postgres')
ok([m['k'] for m in msgs] == ['import'] * 5 + ['auto'] and msgs[0]['b'] == 'Instagram · REVIEW' and msgs[1]['o'] and not msgs[0]['o'], 'the chat: their DMs as theirs, Kyenzo\'s as his, then the hello')
h = msgs[-1]
ok('move 4.Qxf7+' in h['b'] and '<' not in h['b'] and h['c']['href'] == '#fix-moment' and h['c']['card']['from'] == 'h5' and 'evil' not in h['c']['card'] and h['c']['card']['title'] == 'Move 4 b', 'the hello: move filled, no tags, the card cleaned: ' + json.dumps(h['c']['card']))
ok(q("select app_email || '|' || array_to_string(tags, ',') from public.smm_leads where id = '%s'" % LEAD, None, 'postgres') == 'anna@x.be|in_app,invited', 'the lead is linked to the app account')
ok(q("select public.lc126_invite_claim('%s', null, null, '')" % TOK, U2).get('error') == 'claimed', 'nobody else can claim it')
c2 = q("select public.lc126_invite_claim('%s', '%s'::jsonb, null, 'Anna')" % (TOK, J(CARD)), U1)
ok(c2.get('ok') and c2['imported'] == 0 and not c2['sent'], 'claiming again: nothing doubles')
ok(q("select public.lc126_invite_claim('%s', '%s'::jsonb, null, '')" % (TOK, J({'fen': 'not a fen'})), U1).get('sent') is False, 'a bad card is not posted')
ok(q("select public.smm_invite_list('%s', '%s')" % (WS, LEAD), OWN)['rows'][0]['claimed_at'] is not None, 'the owner sees it claimed')

# ---------- timed messages ----------
ok(q("select public.lc126_dm('day2', '{}'::jsonb, 'Anna')", U1).get('why') == 'no_mistake', 'day 2 without a mistake: nothing')
d2 = q("select public.lc126_dm('day2', '%s'::jsonb, 'Anna')" % J({'move': '12...Nd4', 'mistake': 'It left the e5 pawn.', 'card': CARD}), U1)
ok(d2.get('sent'), 'day 2 with a mistake: sent')
last = q("select json_build_object('b', body, 'c', cta) from public.lc72_msgs where user_id = '%s' order by id desc limit 1" % U1, None, 'postgres')
ok('Move 12...Nd4: It left the e5 pawn.' in last['b'] and last['c']['card']['to'] == 'f7' and last['c']['href'] == '#trim', 'day 2 text and card: ' + last['b'])
ok(q("select public.lc126_dm('day2', '%s'::jsonb, 'Anna')" % J({'move': 'x'}), U1).get('sent') is False, 'day 2 only once')
ok(q("select public.lc126_dm('day3', '{}'::jsonb, 'Anna')", U1).get('why') in ('not_day', 'today'), 'day 3 too early for a 30-hour old account')
ok(q("select public.lc126_dm('day3', '{}'::jsonb, 'Bob')", U2).get('sent') is True, 'a 7-day old account: day 3 is sent')
ok(q("select public.lc126_dm('day7', '{}'::jsonb, 'Bob')", U2).get('why') == 'today', 'at most one timed message a day')
q("update public.lc72_auto_log set sent_at = now() - interval '2 days' where user_id = '%s'" % U2, None, 'postgres')
ok(q("select public.lc126_dm('day7', '{}'::jsonb, 'Bob')", U2).get('why') == 'member', 'day 7 (the trial) is not for a Pro member')
ok(q("select public.lc126_dm('elo50', '%s'::jsonb, 'Bob')" % J({'gain': 'abc'}), U2).get('why') == 'gain', 'elo50 needs +50 (a bad number counts as 0)')
e = q("select public.lc126_dm('elo50', '%s'::jsonb, 'Bob')" % J({'gain': 62, 'start': 1180, 'now': 1242}), U2)
last = q("select json_build_object('b', body, 'c', cta) from public.lc72_msgs where user_id = '%s' order by id desc limit 1" % U2, None, 'postgres')
ok(e.get('sent') and '+62 Elo, Bob! 1180 to 1242' in last['b'] and 'schedule' in last['b'] and last['c']['href'] == '#progress', 'elo50 for a member: no trial upsell: ' + last['b'])
e = q("select public.lc126_dm('elo50', '%s'::jsonb, 'Anna')" % J({'gain': 55, 'start': 800, 'now': 855}), U1)
last = q("select json_build_object('b', body, 'c', cta) from public.lc72_msgs where user_id = '%s' order by id desc limit 1" % U1, None, 'postgres')
ok(e.get('sent') and '7 days free' in last['b'] and last['c']['href'] == '#upgrades', 'elo50 for a free player: the Pro upsell')
ok(q("select public.lc126_dm('challenge', '%s'::jsonb, 'Anna')" % J({'id': 'sprint', 'challenge': 'the 2-Week Sprint'}), U1).get('sent'), 'a challenge: sent')
ok(q("select public.lc126_dm('challenge', '%s'::jsonb, 'Anna')" % J({'id': 'sprint', 'challenge': 'the 2-Week Sprint'}), U1).get('sent') is False, 'the same challenge: once')
ok(q("select public.lc126_dm('challenge', '%s'::jsonb, 'Anna')" % J({'id': 'b30', 'challenge': 'the 30 days'}), U1).get('sent'), 'another challenge: sent')
ok(q("select public.lc126_dm('challenge', '%s'::jsonb, 'Anna')" % J({'id': 'BAD ID'}), U1).get('error') == 'bad_challenge', 'a bad challenge id')
ok(q("select public.lc126_dm('inv_fixed', '%s'::jsonb, 'Anna')" % J({'tendency': 'Move: missing their threat'}), U1).get('sent'), 'inv_fixed: sent')
ok(q("select public.lc126_dm('welcome', '{}'::jsonb, 'Anna')", U1).get('error') == 'bad_event', 'other events are not for this function')
ok(q("select public.lc126_dm('day2', '%s'::jsonb, 'K')" % J({'move': 'x'}), OWN).get('why') == 'owner', 'never to the owner')
ok('_error' in q("select public._lc126_post('%s', 'day2', 'x', '{}'::jsonb, null, '')" % U1, U1), 'members cannot post as Kyenzo directly')

# ---------- Review Vault ----------
ok('_error' in q("select public.rv_admin_save('{\"title\":\"x\"}'::jsonb)", U1), 'only the owner adds reviews')
s = q("select public.rv_admin_save('%s'::jsonb)" % J({'title': 'Caro-Kann: the endgame he did not see', 'category': 'Endgames', 'level': '1200-1600', 'summary': 'Rook ending', 'video_url': 'https://youtu.be/abc', 'pgn': '1. e4 c6'}), OWN)
ok(s.get('ok'), 'the owner adds a review')
ok(q("select public.rv_admin_save('%s'::jsonb)" % J({'title': 'x', 'video_url': 'javascript:alert(1)'}), OWN).get('error') == 'video_url', 'only https video links')
pub = q("select public.rv_list()", None, 'anon')
ok(not pub['access'] and pub['items'][0]['title'].startswith('Caro') and pub['items'][0]['video_url'] == '' and pub['items'][0]['has_video'], 'anon: titles yes, no video link')
ok(not q("select public.rv_list()", U1)['access'], 'a free member: no access')
v = q("select public.rv_list()", U3)
ok(v['access'] and v['why'] == 'vip' and v['items'][0]['video_url'] == 'https://youtu.be/abc', 'VIP: included')
ok('_error' in q("select public._rv_grant('anna@x.be', 'cs_1', 6000)", U1), 'members cannot grant themselves the vault')
q("select public._rv_order('cs_1', 'anna@x.be', 6000, 'w2'); select public._rv_grant('anna@x.be', 'cs_1', 6000)", None, 'postgres')
ok(q("select public.rv_list()", U1)['why'] == 'bought', 'after the payment: access')
q("select public._rv_refund('cs_1')", None, 'postgres')
ok(not q("select public.rv_list()", U1)['access'], 'a refund takes it back')
ok(q("select public.rv_admin_grant('anna@x.be', true)", OWN).get('ok') and q("select public.rv_list()", U1)['why'] == 'bought', 'the owner can give it by hand')
ok(q("select public.rv_admin_list()", OWN)['buyers'] == 1, 'the owner list counts the buyers')

# ---------- churn and quick replies ----------
ok(q("select public.lc128_churn_note('bad', '', '', false)", U2).get('error') == 'reason', 'churn: unknown reason refused')
ok(q("select public.lc128_churn_note('price', 'too <b>much</b>', 'yearly', true)", U2).get('ok'), 'churn: a reason with the offer taken')
rep = q("select public.lc128_churn_report(30)", OWN)
ok(rep['by_reason'] == {'price': 1} and rep['took'] == 1 and rep['rows'][0]['detail'] == 'too b much /b', 'churn report for the owner')
ok('_error' in q("select public.lc128_churn_report(30)", U2), 'the report is admin only')
ok(q("select public.smm_quick_replies_save('%s', '%s'::jsonb)" % (WS, J([{'title': 'Price', 'text': 'EUR 3.83 a week'}, {'title': '', 'text': 'x'}])), U1).get('error') == 'not_allowed', 'quick replies: editors only')
qr = q("select public.smm_quick_replies_save('%s', '%s'::jsonb)" % (WS, J([{'title': 'Price', 'text': 'EUR 3.83 a week'}, {'title': '', 'text': 'x'}])), OWN)
ok(qr.get('n') == 1 and q("select settings->'quick_replies'->0->>'title' from public.smm_workspaces where id = '%s'" % WS, None, 'postgres') == 'Price', 'quick replies saved, the empty one dropped')
print('lc126_sql: %d passed, %d failed' % (P, F))
raise SystemExit(1 if F else 0)
