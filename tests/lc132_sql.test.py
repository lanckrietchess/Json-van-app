#!/usr/bin/env python3
"""PostgreSQL test for sql/20261209200000_lc132_dm_activation_bulk_tour.sql (LC132, 9.96.0), on the real Social Media Manager SQL
(lc122 ... lc122e), lc126 (invites) and lc129 (DM funnel, trigger words).
Style from Kyenzo's own DMs; default openers for the owner workspace only; tags right (new_lead, dm_ig, dm_tt, in_app, pro) with the
unmanaged tags kept; our message tags at once; a draft for every open lead (opener / suggested reply, never for "no"); the bridge to the
app with ONE personal link per lead (with the chess username from their message) and only once; claiming brings the DMs that came after
the link; the PRO menu (1 / 2 / 3, 30 minutes, buttons), for members and guests; the owner sends a word; trigger words with options are
saved and checked; bulk update: preview, confirm, personal links, opt-outs out, one per person per 7 days, follow-ups replaced, partner
workspace without personal links, list, cancel; the internal functions are not callable by members; the hourly job runs.
Run: python3 tests/lc132_sql.test.py (needs a local PostgreSQL 16)."""
import os, subprocess, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = lambda f: open(os.path.join(ROOT, 'sql', f)).read()
src = open(os.path.join(ROOT, 'tests', 'lc126_sql.test.py')).read()
LC72 = src[src.index('-- lc72 (the real shapes)'):src.index('-- smm (the real columns')].replace('\\\\', '\\')   # the source text has the Python escapes
DB = 'lc132'
OWN, PART, U1, U2 = ('00000000-0000-0000-0000-0000000000ff', '00000000-0000-0000-0000-0000000000b0', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a2')
SETUP = """
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end $$;
create extension if not exists pgcrypto;
create schema if not exists auth;
create table auth.users(id uuid primary key, email text, created_at timestamptz default now());
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
create schema vault; create table vault.secrets(id uuid primary key default gen_random_uuid(), secret text, name text unique, description text);
create view vault.decrypted_secrets as select id, name, secret as decrypted_secret from vault.secrets;
create or replace function vault.create_secret(s text, n text, d text) returns uuid language sql as $$ insert into vault.secrets(secret,name,description) values (s,n,d) returning id $$;
create or replace function vault.update_secret(i uuid, s text, n text, d text) returns void language sql as $$ update vault.secrets set secret = s where id = i $$;
create table public.admin_users(user_id uuid primary key);
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.admin_users where user_id = auth.uid()) $$;
create or replace function public._lc_require_admin() returns void language plpgsql security definer set search_path = public as $$ begin if not public.is_admin() then raise exception 'admin only'; end if; end $$;
create table public.lc7_members(email text, account_type text, banned boolean);
create table public.lc45_payment_events(id bigserial, source text, status text, email text, amount_cents int, created_at timestamptz default now());
create table public.social_tokens(platform text primary key, access_token text, account_id text, username text);
create table public.licenses(email text, tier int, source text, kind text, expires_at timestamptz, flags jsonb default '{}', revoked boolean default false, lifetime boolean default false);
create or replace function public._lc26_email() returns text language sql stable as $$ select email from auth.users where id = auth.uid() $$;
grant usage on schema public, auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
""" + LC72 + """
insert into auth.users(id, email) values ('%(OWN)s','lanckrietchess@gmail.com'), ('%(PART)s','club@x.be'), ('%(U1)s','anna@x.be'), ('%(U2)s','pro@x.be');
insert into public.admin_users values ('%(OWN)s');
insert into public.lc7_members values ('club@x.be','business',false), ('anna@x.be','free',false);
insert into public.licenses(email, tier, source, kind) values ('pro@x.be', 2, 'stripe', 'sub');
""" % dict(OWN=OWN, PART=PART, U1=U1, U2=U2)

def psql(args, text): return subprocess.run(['su', 'postgres', '-c', 'psql ' + args], input=text, capture_output=True, text=True)
subprocess.run(['pg_ctlcluster', '16', 'main', 'start'], capture_output=True)
psql('-q -c "drop database if exists %s" -c "create database %s"' % (DB, DB), '')
def apply(name, text):
    r = psql('-q -d %s -v ON_ERROR_STOP=1' % DB, text); assert r.returncode == 0, name + ': ' + r.stderr[-1500:]
apply('setup', SETUP)
for f in ['20261204100000_lc122_social_media_manager.sql', '20261204180000_lc122b_dm_corpus_challenger.sql', '20261206100000_lc122c_fb_login.sql',
          '20261206200000_lc122d_playbook_inbox.sql', '20261207200000_lc122e_triggers_crm_content_kpi.sql', '20261208100000_lc126_funnel_dm_vault.sql',
          '20261209100000_lc129_dm_funnel_triggers.sql']:
    apply(f, S(f))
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
PG = lambda s: q(s, None, 'postgres')
J = lambda o: json.dumps(o).replace("'", "''")

WS = q("select public.smm_bootstrap()", OWN)['workspaces'][0]['id']
WSP = [w for w in q("select public.smm_bootstrap()", PART)['workspaces'] if w['kind'] == 'partner'][0]['id']
L = {k: '44444444-0000-0000-0000-0000000000%02d' % i for i, k in enumerate(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'p', 'x'], 1)}
def lead(k, ws, platform='instagram', ext='', name='', tags='{}', extra=''):
    PG("insert into public.smm_leads(id, workspace_id, platform, handle, ext_user_id, display_name, source, tags%s) values ('%s', '%s', '%s', '%s_h', '%s', '%s', 'manual', '%s'%s)"
       % ((', ' + extra.split('=')[0]) if extra else '', L[k], ws, platform, k, ext, name, tags, (', ' + extra.split('=', 1)[1]) if extra else ''))
def msg(k, ws, d, body, ago):
    PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, at, origin, sent_by) values ('%s', '%s', '%s', '%s', now() - interval '%s', 'api', %s)"
       % (ws, L[k], d, body.replace("'", "''"), ago, "'instagram'" if d == 'out' else 'null'))
# Kyenzo's own DMs (the style): "Hey ..." with a capital and no full stop at the end
lead('h', WS, ext='igsid-h', name='Hans')
for i in range(25): msg('h', WS, 'out', 'Hey man how is it going %d' % i, '%d hours' % (200 + i))
apply('lc132', S('20261209200000_lc132_dm_activation_bulk_tour.sql'))
apply('lc132 again', S('20261209200000_lc132_dm_activation_bulk_tour.sql'))

# ---------- style and default openers ----------
st = q("select public.smm_style('%s')" % WS, OWN)
ok(st.get('ok') and st['style']['greet'] == 'hey' and st['style']['n'] >= 25 and st['sample'] == 'Hey, thanks for the follow. How is your chess going?', 'his style is read from his own DMs: ' + json.dumps(st)[:200])
ok(PG("select count(*) from public.smm_openers where workspace_id = '%s'" % WS) == 5 and PG("select count(*) from public.smm_openers where workspace_id = '%s'" % WSP) == 0,
   'five default openers in the owner workspace (once, also after a second run), none in a partner workspace')
fo = PG("select json_build_object('a', a_text, 'f', followups) from public.smm_openers where workspace_id = '%s' and trigger = 'follow'" % WS)
ok(fo['a'] == 'Hey, thanks for the follow. How is your chess going?' and any('What is holding you back' in x['text'] for x in fo['f']) and next(x for x in fo['f'] if x['when'] == 'no')['text'].startswith('No problem'),
   'the follow opener in his style, with "what is holding you back?" follow-ups per answer')
ok(q("select public.smm_style('%s')" % WS, U1).get('error') == 'not_allowed', 'the style needs a workspace role')

# ---------- tags ----------
lead('a', WS, name='Ann Lee', extra="trigger='follow'")
lead('b', WS, ext='igsid-b', name='Bob', tags='{new_lead,no_reply}', extra="last_out_at=now() - interval '3 days'")
lead('c', WS, platform='tiktok', name='Cleo', extra="last_out_at=now() - interval '2 days'")
lead('d', WS, ext='igsid-d', name='Dirk', extra="last_out_at=now() - interval '1 day'")
r = q("select public.smm_retag('%s')" % WS, OWN)
tg = lambda k: PG("select array_to_string(array(select x from unnest(tags) x where x not in ('IG', 'TT') order by x), ',') from public.smm_leads where id = '%s'" % L[k])   # IG / TT = lc129's source tags
ok(r.get('ok') and tg('a') == 'new_lead' and tg('b') == 'dm_ig,no_reply' and tg('c') == 'dm_tt', 'retag: new lead, DM flow IG / TT, an unmanaged tag kept, a wrong new_lead removed: ' + json.dumps(r))
PG("update public.smm_leads set app_email = 'pro@x.be' where id = '%s'" % L['d'])
ok(tg('d') == 'dm_ig,in_app,pro', 'linking an app account tags Pro and In the app at once: ' + tg('d'))
PG("update public.smm_leads set app_email = null where id = '%s'" % L['d'])
ok(set(tg('d').split(',')) == {'dm_ig'}, 'unlinking takes the app tags away')
ok(q("select public._smm_retag('%s')" % WS, OWN).get('_error'), 'members and the owner cannot call the internal retag directly')
ok(q("select public.smm_retag('%s')" % WS, U1).get('error') == 'not_allowed', 'retag needs an editor')
PG("insert into public.smm_messages(workspace_id, lead_id, dir, body) values ('%s', '%s', 'out', 'hey Ann')" % (WS, L['a']))
ok(tg('a') == 'dm_ig', 'our first message: new_lead goes, DM flow IG comes')

# ---------- a draft for every open lead ----------
lead('e', WS, ext='igsid-e', name='Eva', extra="last_in_at=now() - interval '2 hours'")
PG("update public.smm_leads set last_out_at = now() - interval '3 hours' where id = '%s'" % L['e'])
msg('e', WS, 'out', 'Hey Eva, what is your rating?', '3 hours')
msg('e', WS, 'in', 'I am 1400 rapid', '2 hours')
lead('f', WS, ext='igsid-f', name='Finn', extra="last_in_at=now() - interval '3 hours'")
msg('f', WS, 'in', 'no thanks', '3 hours')
lead('x', WS, name='Xena', extra="trigger='like'")
od = q("select public.smm_open_drafts('%s')" % WS, OWN)
dr = lambda k: PG("select coalesce(json_agg(json_build_object('k', kind, 'b', body, 'r', reason)), '[]') from public.smm_drafts where lead_id = '%s' and status = 'pending'" % L[k])
ok(od.get('ok') and od['openers'] >= 1 and od['replies'] >= 1, 'open-lead drafts made: ' + json.dumps(od)[:200])
ok(dr('x') and dr('x')[0]['k'] == 'opener' and dr('x')[0]['b'] == 'Hey, thanks for the like. How is your chess going?', 'a new lead gets its trigger opener as a draft: ' + json.dumps(dr('x')))
ok(dr('e') and dr('e')[0]['k'] == 'reply' and 'good level to build on' in dr('e')[0]['b'] and 'rating' in dr('e')[0]['r'], 'they wrote a rating last: a suggested reply that asks what holds them back: ' + json.dumps(dr('e')))
ok(dr('f') == [], 'they said no: no draft')
n0 = PG("select count(*) from public.smm_drafts where workspace_id = '%s' and status = 'pending'" % WS)
q("select public.smm_open_drafts('%s')" % WS, OWN)
ok(PG("select count(*) from public.smm_drafts where workspace_id = '%s' and status = 'pending'" % WS) == n0, 'running it again adds nothing (one pending draft per lead)')

# ---------- the bridge with the personal link ----------
op = PG("select id from public.smm_openers where workspace_id = '%s' and trigger = 'follow'" % WS)
lead('g', WS, ext='igsid-g', name='Gert Jansen', extra="opener_id='%s'" % op)
PG("update public.smm_leads set opener_at = now() - interval '2 hours', opener_reply_at = now() - interval '90 minutes' where id = '%s'" % L['g'])
msg('g', WS, 'out', 'Hey, thanks for the follow. How is your chess going?', '2 hours')
msg('g', WS, 'in', 'good! my profile chess.com/member/gert_j', '95 minutes')
msg('g', WS, 'out', 'I hear you. What is holding you back right now?', '80 minutes')
PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, origin) values ('%s', '%s', 'in', 'I blunder pieces in every game', 'live')" % (WS, L['g']))
b = dr('g')
url = b[0]['b'].split('personal link: ')[1].split('\n')[0] if b and 'personal link: ' in b[0]['b'] else ''
ok(b and b[0]['k'] == 'opener_reply' and b[0]['r'].startswith('Bridge to the app') and 'u=gert_j&site=chesscom&src=inv&inv=' in url and b[0]['b'].endswith('keep talking here'),
   'their answer to "what is holding you back?": the bridge, with a personal link that knows the chess username: ' + json.dumps(b)[:300])
inv = PG("select json_build_object('t', token, 'n', jsonb_array_length(context), 'u', username) from public.lc126_invites where lead_id = '%s'" % L['g'])
ok(inv['n'] == 4 and inv['u'] == 'gert_j' and 'invited' in tg('g'), 'the link carries the whole stored chat and the lead is tagged invited')
PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, origin) values ('%s', '%s', 'in', 'hello?', 'live')" % (WS, L['g']))
ok(PG("select count(*) from public.lc126_invites where lead_id = '%s'" % L['g']) == 1 and PG("select count(*) from public.smm_drafts where lead_id = '%s' and reason like 'Bridge%%'" % L['g']) == 1, 'the bridge comes once')
ok(PG("select public._smm_fill('%s', '%s', 'again {app_link}')" % (WS, L['g'])) == 'again ' + url, '{app_link} reuses the same personal link for that lead')
ok(PG("select public._smm_fill('%s', null, '{app_link}')" % WS).endswith('app.html?src=dm_ig'), 'without a lead {app_link} is the general link')
lead('p', WSP, ext='igsid-p', name='Pia', extra="opener_id='%s'" % op)
PG("update public.smm_leads set opener_at = now() - interval '2 hours', opener_reply_at = now() - interval '90 minutes' where id = '%s'" % L['p'])
msg('p', WSP, 'out', 'what holds you back?', '80 minutes')
PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, origin) values ('%s', '%s', 'in', 'time', 'live')" % (WSP, L['p']))
ok(dr('p') == [] and PG("select count(*) from public.lc126_invites where lead_id = '%s'" % L['p']) == 0, 'a partner workspace gets no bridge and no app link')

# ---------- signing in brings the DMs that came after the link ----------
cl = q("select public.lc126_invite_claim('%s', null, '{}'::jsonb, 'Gert')" % inv['t'], U1)
ok(cl.get('ok') and cl['imported'] == 5, 'claiming imports the 4 DMs in the link plus the one that came after it: ' + json.dumps(cl))
ok(PG("select app_email from public.smm_leads where id = '%s'" % L['g']) == 'anna@x.be' and 'in_app' in tg('g'), 'the lead is linked and tagged In the app')

# ---------- the PRO menu ----------
pro = PG("select json_build_object('k', kind, 'n', jsonb_array_length(options)) from public.lc129_triggers where word = 'PRO'")
ok(pro == {'k': 'menu', 'n': 3}, 'PRO is a menu with three options')
def member_says(uid, text): PG("insert into public.lc72_msgs(user_id, from_owner, kind, body) values ('%s', false, 'chat', '%s')" % (uid, text))
last = lambda uid: PG("select json_build_object('b', body, 'c', cta) from public.lc72_msgs where user_id = '%s' and from_owner order by id desc limit 1" % uid)
member_says(U2, 'PRO')
m = last(U2)
ok(m and '1. Explanation' in m['b'] and '3. Interactive tour' in m['b'] and [o['say'] for o in m['c']['opts']] == ['1', '2', '3'], 'PRO: the menu with three buttons: ' + json.dumps(m)[:200])
member_says(U2, '2')
ok('video is on its way' in last(U2)['b'] and last(U2)['c']['href'] == '#pro-tour', 'reply 2 with no video set: says so and offers the tour')
member_says(U2, '3')
ok(last(U2)['c']['href'] == '#pro-tour' and 'tour' in last(U2)['b'], 'reply 3: the tour')
member_says(U2, '1')
ok('A free engine tells you a move was bad' in last(U2)['b'] and last(U2)['c']['href'] == '#upgrades', 'reply 1: the explanation with the comparison')
n1 = PG("select count(*) from public.lc72_msgs where user_id = '%s' and from_owner" % U2)
member_says(U2, '7')
ok(PG("select count(*) from public.lc72_msgs where user_id = '%s' and from_owner" % U2) == n1, 'a number that is no option gets nothing')
PG("update public.lc129_menu set at = now() - interval '31 minutes'")
member_says(U2, '1')
ok(PG("select count(*) from public.lc72_msgs where user_id = '%s' and from_owner" % U2) == n1, 'after 30 minutes a number is just a number')
T2 = q("select public.smm_invite_create('%s', null, '', 'kid_b', 'chesscom', 'Kim')" % WS, OWN)['token']
g1 = q("select public.lc129_say('%s', 'PRO please')" % T2, None, 'anon')
g2 = q("select public.lc129_say('%s', '3')" % T2, None, 'anon')
ok(g1.get('answered') and g2.get('answered') and g2['messages'][-1]['cta']['href'] == '#pro-tour', 'a guest in the app before signing in gets the same menu and options')
os_ = q("select public.lc129_owner_send('%s', null, 'LIST', null)" % T2, OWN)
ok(os_.get('ok') and os_['to'] == 'guest' and 'PRO: Pro membership' in os_['body'], 'Kyenzo sends the product list himself (menu words in the list)')
ok(q("select public.lc129_owner_send('%s', null, 'PRO', 2)" % T2, U1).get('_error'), 'only the admin can send as Kyenzo')
ok(q("select public.lc129_owner_send(null, '%s', 'PRO', 1)" % U1, OWN).get('to') == 'coach_chat', 'or to a member in the coach chat')
sv = q("select public.lc129_trigger_save('%s'::jsonb)" % J({'word': 'TOUR', 'kind': 'menu', 'title': 'Tour', 'body': 'Pick one', 'options': [{'label': 'Short', 'body': 'a', 'href': '#pro-tour'}, {'label': '', 'body': 'skipped'}, {'label': 'Video', 'video_url': 'https://youtu.be/x'}]}), OWN)
ok(sv.get('ok') and sv['trigger']['kind'] == 'menu' and [o['n'] for o in sv['trigger']['options']] == [1, 2] and sv['trigger']['options'][1]['video_url'] == 'https://youtu.be/x', 'a menu word is saved with numbered options (empty ones dropped)')
ok(q("select public.lc129_trigger_save('%s'::jsonb)" % J({'word': 'BAD', 'kind': 'menu', 'options': [{'label': 'x', 'video_url': 'http://x'}]}), OWN).get('error') == 'video_url', 'an option video must be https')
tt = q("select public.lc129_trigger_test('PRO')", OWN)
ok(tt.get('word') == 'PRO' and len(tt['options']) == 3, 'the test box shows the menu and every option')

# ---------- bulk update ----------
PG("update public.smm_leads set last_in_at = now() - interval '2 hours' where id = '%s'" % L['b'])
PG("insert into public.smm_drafts(workspace_id, lead_id, kind, body) values ('%s', '%s', 'follow_up', 'old follow-up')" % (WS, L['b']))
PG("insert into public.smm_leads(id, workspace_id, platform, handle, ext_user_id, display_name, source, last_in_at) values ('55555555-0000-0000-0000-000000000001', '%s', 'instagram', 'otto', 'igsid-o', 'Otto', 'manual', now() - interval '5 days')" % WS)
PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, at) values ('%s', '55555555-0000-0000-0000-000000000001', 'in', 'please stop messaging me', now() - interval '5 days')" % WS)
pv = q("select public.smm_bulk_preview('%s', '%s'::jsonb)" % (WS, J({'view': 'active', 'days': 60})), OWN)
hs = [x['handle'] for x in pv.get('rows', [])]
ok(pv.get('ok') and 'otto' not in hs and 'b_h' in hs and pv['api'] >= 1 and pv['total'] == pv['api'] + pv['manual'], 'preview: the open DMs, an opt-out left out, API vs Copy & open counted: ' + json.dumps({k: pv.get(k) for k in ('total', 'api', 'manual')}))
rb = next(x for x in pv['rows'] if x['handle'] == 'b_h')
ok(rb['channel'] == 'api' and rb['text'].split(' ', 1)[1].startswith('Bob, huge update just dropped') and rb['text'].split(' ')[0] in ('hey', 'hi') and '[personal link]' in rb['text'], 'the preview text: first name, a varied greeting, the link shown as [personal link]: ' + rb['text'])
ok(q("select public.smm_bulk_create('%s', '{}'::jsonb)" % WS, OWN).get('error') == 'confirm', 'nothing is made without the confirm step')
ok(q("select public.smm_bulk_preview('%s', '{}'::jsonb)" % WS, U1).get('error') == 'not_allowed', 'bulk needs an editor')
cr = q("select public.smm_bulk_create('%s', '%s'::jsonb)" % (WS, J({'confirm': True, 'name': 'Huge update', 'filter': {'view': 'active', 'days': 60}})), OWN)
ok(cr.get('ok') and cr['drafts'] == pv['total'] and cr['api'] == pv['api'], 'confirmed: one draft per person: ' + json.dumps(cr))
bd = PG("select body from public.smm_drafts where lead_id = '%s' and kind = 'bulk'" % L['b'])
ok('src=inv&inv=' in bd and 'Bob' in bd and '{' not in bd, 'each draft has its own personal link: ' + bd)
ok(PG("select status from public.smm_drafts where lead_id = '%s' and kind = 'follow_up' and body = 'old follow-up'" % L['b']) == 'discarded', 'the old follow-up draft is replaced (discarded, not deleted)')
ok(PG("select count(distinct body) from public.smm_drafts where bulk_id = '%s'" % cr['id']) == cr['drafts'], 'every message is unique (own link per person)')
cr2 = q("select public.smm_bulk_create('%s', '%s'::jsonb)" % (WS, J({'confirm': True, 'filter': {'view': 'active', 'days': 60}})), OWN)
ok(cr2.get('ok') and cr2['drafts'] == 0, 'a second update within 7 days reaches nobody twice')
bl = q("select public.smm_bulk_list('%s')" % WS, OWN)
j = next(x for x in bl['jobs'] if x['id'] == cr['id'])
ok(j['counts']['total'] == cr['drafts'] and j['counts']['pending'] == cr['drafts'] and j['counts']['api_now'] == cr['api'], 'the job list counts per status and channel')
ok(q("select public._smm_bulk_next('%s', 5)" % cr['id'], OWN).get('_error'), 'the send queue is for the social function only')
nx = PG("select public._smm_bulk_next('%s', 5)" % cr['id'])
ok(len(nx['next']) == cr['api'] and nx['pending'] == cr['drafts'], 'the social function gets only the drafts it may send by API now')
ok(q("select public.smm_bulk_create('%s', '%s'::jsonb)" % (WS, J({'confirm': True, 'fallback_url': 'http://x'})), OWN).get('error') == 'fallback_url', 'the fallback link must be https')
PG("update public.smm_leads set last_in_at = now() - interval '1 hour', last_out_at = now() - interval '2 hours' where id = '%s'" % L['p'])
pc = q("select public.smm_bulk_create('%s', '%s'::jsonb)" % (WSP, J({'confirm': True, 'fallback_url': 'https://club.example/join'})), PART)
pb = PG("select body from public.smm_drafts where lead_id = '%s' and kind = 'bulk'" % L['p'])
ok(pc.get('ok') and pc['drafts'] == 1 and 'https://club.example/join' in pb and PG("select count(*) from public.lc126_invites where lead_id = '%s'" % L['p']) == 0, 'a partner workspace: its own fallback link, no app invite')
cc = q("select public.smm_bulk_cancel('%s', '%s')" % (WS, cr['id']), OWN)
ok(cc.get('ok') and cc['discarded'] == cr['drafts'] and PG("select status from public.smm_bulk where id = '%s'" % cr['id']) == 'cancelled', 'stop: the drafts not sent yet are discarded')

# ---------- the funnel settings ----------
fs = q("select public.smm_funnel_save('%s', '%s'::jsonb)" % (WS, J({'bridge_text': 'My own bridge <b>{app_link}', 'bridge_on': False, 'auto_open_drafts': False})), OWN)
st2 = q("select public.smm_style('%s')" % WS, OWN)
ok(fs.get('ok') and st2['bridge'] == 'My own bridge  b {app_link}' and st2['bridge_custom'] and st2['bridge_on'] is False and st2['auto_open_drafts'] is False, 'the bridge text, the bridge switch and the hourly drafts are saved (cleaned): ' + json.dumps(st2)[:200])
ok(q("select public.smm_funnel_save('%s', '%s'::jsonb)" % (WS, J({'bridge_text': 'x' * 701})), OWN).get('error') == 'too_long' and q("select public.smm_funnel_save('%s', '{}'::jsonb)" % WS, U1).get('error') == 'not_allowed', 'too long refused; members cannot change it')
# ---------- the hourly job and grants ----------
hj = PG("select public.lc132_smm_hourly()")
ok(hj.get('ok') and len(hj['workspaces']) == 2 and all('error' not in w for w in hj['workspaces']), 'the hourly job runs for every workspace: ' + json.dumps(hj)[:200])
ok(q("select public.lc132_smm_hourly()", OWN).get('_error'), 'the hourly job is not callable from the app')
ok(q("select public.smm_bulk_create('%s', '{}'::jsonb)" % WS, None, 'anon').get('_error'), 'anon cannot call the bulk functions')
ok(q("select public.lc129_owner_send(null, null, 'PRO', 1)", None, 'anon').get('_error'), 'anon cannot send as Kyenzo')
print('%d passed, %d failed' % (P, F))
raise SystemExit(1 if F else 0)
