#!/usr/bin/env python3
"""PostgreSQL test for sql/20261207210000_lc125_kids.sql (LC125, 9.93.0): kids_state needs a session and sees the Kids licence;
kids_save merges and clamps the progress (ids, puzzles, bot games, minutes) and decides the 500 Elo milestone once (all 12 rules,
all 6 basics, 3 wins in the last 5 games against the 500 bot) with a code; the Pro discount helper gives 20 % once and is not
callable by members; the weekly numbers count only this week; kids_admin is admin only.
Run: python3 tests/lc125_sql.test.py (needs a local PostgreSQL 16)."""
import os, subprocess, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SQL = open(os.path.join(ROOT, 'sql', '20261207210000_lc125_kids.sql')).read()
DB = 'lc125'
U1, U2, OWN = '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000ff'
SETUP = """
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end $$;
create extension if not exists pgcrypto;
create schema if not exists auth;
create table auth.users(id uuid primary key, email text);
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
create table public.admin_users(user_id uuid primary key);
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.admin_users where user_id = auth.uid()) $$;
grant usage on schema public, auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
create table public.licenses(id uuid primary key default gen_random_uuid(), email text, tier smallint, flags jsonb default '{}', expires_at timestamptz, revoked boolean default false);
insert into auth.users values ('%s','kid@x.be'), ('%s','b@x.be'), ('%s','lanckrietchess@gmail.com');
insert into public.admin_users values ('%s');
insert into public.licenses (email, tier, flags, expires_at) values ('kid@x.be', 1, '{"kids": true, "plan": "month"}', now() + interval '20 days');
""" % (U1, U2, OWN, OWN)
def psql(args, text): return subprocess.run(['su', 'postgres', '-c', 'psql ' + args], input=text, capture_output=True, text=True)
subprocess.run(['pg_ctlcluster', '16', 'main', 'start'], capture_output=True)
psql('-q -c "drop database if exists %s" -c "create database %s"' % (DB, DB), '')
for name, text in (('setup', SETUP), ('lc125', SQL), ('lc125 again', SQL)):
    r = psql('-q -d %s -v ON_ERROR_STOP=1' % DB, text); assert r.returncode == 0, name + ': ' + r.stderr
P = 0; F = 0
def ok(c, m):
    global P, F
    c = bool(c); P += c; F += (not c); print(('PASS ' if c else 'FAIL ') + m)
def q(sql, uid=None, role='authenticated'):
    pre = ("set role %s; select set_config('test.uid','%s',false);" % (role, uid)) if uid else ''
    r = psql('-q -t -A -d %s -v ON_ERROR_STOP=1' % DB, pre + sql)
    if r.returncode: return {'_error': r.stderr.strip()}
    out = [l for l in r.stdout.strip().split('\n') if l.strip() and l.strip() != 'SET']
    v = out[-1] if out else ''
    try: return json.loads(v)
    except Exception: return v

ok(q("select public.kids_state()", None, 'authenticated') == {'ok': False, 'error': 'sign_in'} or q("set role authenticated; select public.kids_state()")['error'] == 'sign_in', 'no session: sign_in')
s = q("select public.kids_state()", U1)
ok(s['ok'] and s['licensed'] and s['licence']['plan'] == 'month' and s['progress'] is None, 'the Kids licence is seen, no progress yet')
ok(not q("select public.kids_state()", U2)['licensed'], 'another account: no licence')
rules = ['r-board','r-rook','r-bishop','r-queen','r-king','r-knight','r-pawn','r-check','r-mate','r-castle','r-promote','r-passant']
basics = ['b-centre','b-develop','b-castle','b-hang','b-free','b-ccthreats']
d = {'done': rules[:5] + ['x-bad', '<script>'], 'puzzles': 7, 'puzzle_ids': ['km-001', 'zz'], 'bot': {'level': 900, 'games': [{'lv': 120, 'res': 'win'}, {'lv': 300, 'res': 'boom'}]}}
r = q("select public.kids_save('%s'::jsonb, 99)" % json.dumps(d), U1)
ok(r['ok'] and not r['milestone'] and len(r['data']['done']) == 5 and r['data']['bot']['level'] == 500 and r['data']['bot']['games'][0]['lv'] == 100 and r['data']['bot']['games'][1]['res'] == 'loss' and r['data']['puzzle_ids'] == ['km-001'], 'save: bad ids dropped, level and games clamped')
mins = q("select minutes from public.kids_progress where user_id = '%s'" % U1, None, 'postgres')
ok(list(mins.values()) == [30], 'minutes: at most 30 per save, per day')
r = q("select public.kids_save('%s'::jsonb, 5)" % json.dumps({'puzzles': 3}), U1)
ok(r['data']['puzzles'] == 7 and len(r['data']['done']) == 5, 'save: progress never goes backwards')
games = [{'lv': 500, 'res': x} for x in ['win', 'loss', 'win', 'loss']]
r = q("select public.kids_save('%s'::jsonb, 1)" % json.dumps({'done': rules + basics, 'bot': {'level': 500, 'games': games}}), U1)
ok(not r['milestone'], 'milestone: 2 wins of the last 4 at 500 is not enough')
games.append({'lv': 500, 'res': 'win'})
r = q("select public.kids_save('%s'::jsonb, 1)" % json.dumps({'done': rules + basics, 'bot': {'level': 500, 'games': games}}), U1)
ok(r['milestone'] and str(r['code']).startswith('KIDS500-'), 'milestone: every rule + basic and 3 of the last 5 won at 500 -> once, with a code')
r2 = q("select public.kids_save('%s'::jsonb, 1)" % json.dumps({'bot': {'level': 500, 'games': games}}), U1)
ok(not r2['milestone'], 'milestone: only once')
ok(q("select public.kids_state()", U1)['progress']['milestone_code'] == r['code'], 'state shows the code until it is used')
ok('_error' in q("select public._kids_reward_pct('kid@x.be')", U1), 'the discount helper is not callable by members')
ok(q("select public._kids_reward_pct('kid@x.be')", None, 'postgres') == 20, 'discount: 20 % after the milestone')
q("select public._kids_reward_used('kid@x.be', 'cs_1')", None, 'postgres')
ok(q("select public._kids_reward_pct('kid@x.be')", None, 'postgres') == 0 and q("select public.kids_state()", U1)['progress']['milestone_code'] is None, 'discount: once')
ok(q("select public.kids_parent_set('not-an-email', 'Lou', true)", U1)['error'] == 'email', 'parent e-mail is checked')
ok(q("select public.kids_parent_set('Mum@x.be', '<b>Lou</b>', true)", U1)['ok'] and q("select parent_email from public.kids_progress where user_id = '%s'" % U1, None, 'postgres') == 'mum@x.be', 'parent e-mail and the child name are saved')
w = q("select public._kids_week('%s')" % U1, None, 'postgres')
ok(w['to'] == 'mum@x.be' and w['kid'] == 'bLou/b' and w['minutes'] == 38 and w['done_new'] == 18 and w['games'] == 5 and w['wins'] == 3 and w['bot_level'] == 500, 'weekly numbers: %s' % w)
q("select public._kids_week_done('%s', 'sent', null)" % U1, None, 'postgres')
w = q("select public._kids_week('%s')" % U1, None, 'postgres')
ok(w['done_new'] == 0 and w['games'] == 0 and q("select count(*) from public.kids_mail_log", None, 'postgres') == 1, 'after the mail: next week counts from here, the mail is logged')
ok(q("select public.kids_admin()", U1)['error'] == 'not_allowed', 'kids_admin: not for members')
a = q("select public.kids_admin()", OWN)
ok(a['ok'] and len(a['kids']) == 1 and a['kids'][0]['licensed'] and len(a['mails']) == 1, 'kids_admin: the owner sees the child, the licence and the mail')
print('%d passed, %d failed' % (P, F)); raise SystemExit(1 if F else 0)
