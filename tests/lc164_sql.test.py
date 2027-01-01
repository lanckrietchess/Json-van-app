#!/usr/bin/env python3
"""PostgreSQL test for LC164 (9.126.0): "Delete my account" removes the person from every table that names one, and only that person.
The tables are made from tests/fixtures/live_person_tables.json (the columns of the live database, read on 24 Dec 2026), so a column that does not
exist live fails here. Run: python3 tests/lc164_sql.test.py (needs a local PostgreSQL 16)."""
import os, re, json, glob, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); DB = 'lc164'
SQLF = os.path.join(ROOT, 'sql', '20261224400000_lc164_delete_everything.sql'); SRC = open(SQLF, encoding='utf8').read()
LIVE = json.load(open(os.path.join(ROOT, 'tests', 'fixtures', 'live_person_tables.json')))
npass = nfail = 0
def ok(c, m):
    global npass, nfail
    if c: npass += 1; print('  ok  ' + m)
    else: nfail += 1; print('  FAIL ' + m)
def psql(args, text): return subprocess.run(['su', 'postgres', '-c', 'psql ' + args], input=text, capture_output=True, text=True)
subprocess.run(['pg_ctlcluster', '16', 'main', 'start'], capture_output=True)
psql('-q -c "drop database if exists %s" -c "create database %s"' % (DB, DB), '')
def PG(sql, uid=None, mail='', admin=False, role=None, fail=False):
    pre = "set test.uid = '%s'; set test.email = '%s'; set test.admin = '%s';" % (uid or '', mail, '1' if admin else '0') + (' set role %s;' % role if role else '')
    r = psql('-q -t -A -v ON_ERROR_STOP=1 -d ' + DB, pre + sql)
    if fail: return r.returncode != 0
    assert r.returncode == 0, sql[:200] + '\n' + r.stderr[-1500:]
    return r.stdout.strip()

# the newest file that makes the function again has the full list; later versions only add rows to lc164_list
NEWF = [f for f in sorted(glob.glob(os.path.join(ROOT, 'sql', '*.sql'))) if 'create or replace function public._lc164_wipe' in open(f, encoding='utf8').read()][-1]; NEW = open(NEWF, encoding='utf8').read()
ROW = r"\('([a-z0-9_]+)',\s*'([a-z_]+)',\s*'([uedt])',\s*'([a-z_]*)'\)"
LIST = [m for m in re.findall(ROW, re.sub(r'check \(k in [^)]*\)', '', NEW))]
for f in sorted(glob.glob(os.path.join(ROOT, 'sql', '*.sql'))):
    for x in re.findall(r"insert into public\.lc164_list[^;]*;", open(f, encoding='utf8').read()): LIST += re.findall(ROW, x)
SPECIAL = set(re.findall(r'public\.([a-z0-9_]+)', NEW[NEW.index('things that point at'):NEW.index('-- the list:')]))
# tables made in sql/ that are not live yet count as live here
made = {}
for f in sorted(glob.glob(os.path.join(ROOT, 'sql', '*.sql'))):
    for m in re.finditer(r'create table (?:if not exists )?public\.([a-z0-9_]+)\s*\(', open(f, encoding='utf8').read(), re.I):
        body = m.string[m.end():]; d = 1; j = 0
        while d and j < len(body): d += {'(': 1, ')': -1}.get(body[j], 0); j += 1
        made[m[1].lower()] = set(re.findall(r'(?:^|,)\s*([a-z_]+)\s+(?:uuid|text|citext)', re.sub(r'--[^\n]*', '', body[:j - 1]), re.I))
for x in {t for t, *_ in LIST}:
    if x not in LIVE and x in made: LIVE[x] = {c: 'text' for c in sorted(made[x])}
# Kept on purpose: money and law, moderation of others, the owner's and partners' own records, testers, statistics without a person
KEEP = set('''lc_ops_tokens lc_purchase_events lc_subscription_audit lc14_keys lc14_orders lc45_payment_events lc34_pro_sales lc36_token_credits lc36_deletion_requests lc70_orders lc70_grants lc70_items lc73_customers
 lc73_disc_used lc73_ref_rewards lc73_sub_events lc73_trials lc78_vault_owners lc97_downsell lc99_consents lc100_withdrawals lc155_claims licenses license_devices skool_purchases kids_subs rv_access rv_orders
 lc151_ledger lc151_partners lc73_links lc73_partners lc73_views lc98_lanes lc143_testers lc94_excluded lc94_funnel_archive admin_users lc71_items smm_members social_member_links smm_accounts smm_tokens social_tokens smm_interactions
 smm_messages smm_sync lc204_seats token_spend token_ledger token_grant_log token_bonus sync_accounts sync_games lc19_golden_tickets lc106_ref_pending lc191_refunds lc111_none'''.split())
# these clean themselves when the account goes: a trigger on auth.users, or a reference to it with on delete cascade (looked up in the SQL below)
OWN = {'lc166_subs': 'lc166_user_gone', 'lc170_mail': 'references auth.users on delete cascade', 'lc171_gifts': 'lc171_user_gone', 'lc170_out': 'delete from public.lc170_out where to_email', 'lc172_given': 'create or replace function public._lc172_tidy()',
       'lc174_months': 'delete from public.lc174_months x where not exists (select 1 from auth.users', 'lc177_errors': "delete from public.lc177_errors where at < now() - interval '60 days'"}   # lc172_given: every night the address of an account that is gone is emptied. The other two: sql/20261228100000_lc178_tidy.sql
MEMBER = {t for t, c in LIVE.items() if 'member_id' in c}   # hang on lc7_members (foreign keys, on delete cascade or set null): gone with the member row

print('--- the list against the live tables')
ok(len(LIST) > 100, '%d places in the list' % len(LIST))
wrong = [(t, c) for t, c, k, a in LIST if t not in LIVE or c not in LIVE[t] or (a and a not in LIVE[t])]
ok(not wrong, 'every table and column in it exists live, or in sql/' + (': NOT %s' % wrong if wrong else ''))
covered = {t for t, *_ in LIST} | SPECIAL
PERSON = ('user_id', 'uid', 'email', 'user_email', 'claimed_uid', 'claimed_email', 'device', 'from_id', 'to_id', 'to_email', 'from_email', 'aid', 'requester', 'reporter')
left = sorted(t for t, c in LIVE.items() if any(x in c for x in PERSON) and t not in covered and t not in KEEP and t not in MEMBER)
ok(not left, 'no live table with a person in it is forgotten' + (': FORGOTTEN %s' % left if left else ''))
new = sorted(t for t, c in made.items() if c & set(PERSON) and t not in covered and t not in KEEP and t not in MEMBER and t not in OWN)
ALLSQL = '\n'.join(open(f, encoding='utf8').read() for f in glob.glob(os.path.join(ROOT, 'sql', '*.sql')))
ok(all(v in ALLSQL for v in OWN.values()), 'the tables that clean themselves really do: ' + ', '.join(OWN))
ok(not new, 'nor one made in sql/ (a new table with a person in it needs a line in _lc164_wipe or in KEEP here)' + (': %s' % new if new else ''))

print('--- a database with those tables')
UU = {'user_id', 'uid', 'claimed_uid', 'from_id', 'to_id', 'a', 'b', 'requester', 'reporter', 'target', 'created_by', 'lead_id'}
def typ(t, c, k):
    if t == 'lc73_tribes' and c == 'owner': return 'uuid'
    if t in ('smm_leads', 'lc7_members', 'profiles', 'admin_users') and c in ('id', 'user_id'): return 'uuid'
    if t == 'lc14_keys' and c in ('issued_to', 'redeemed_by'): return 'uuid'
    return 'uuid' if c in UU and k == 's' else 'bigint' if k == 'n' else 'boolean' if k == 'b' else 'text'
ddl = "create role anon; create role authenticated; create role service_role;" if 'anon' not in psql('-q -t -A -c "select rolname from pg_roles"', '').stdout else ''
ddl += """create schema auth; create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create function public._lc26_email() returns text language sql stable as $$ select lower(coalesce(current_setting('test.email', true), '')) $$;
create function public.is_admin() returns boolean language sql stable as $$ select coalesce(current_setting('test.admin', true), '0') = '1' $$;
create function public._lc_require_admin() returns void language plpgsql as $$ begin if not public.is_admin() then raise exception 'not_admin'; end if; end $$;
create table public.rate (k text); create function public.lc7_rate_ok(a text, b text, n int, w interval) returns boolean language plpgsql as $$ begin insert into public.rate values (a || b); return (select count(*) <= n from public.rate where k = a || b); end $$;
grant usage on schema public, auth to anon, authenticated;
"""
for t, cols in LIVE.items(): ddl += 'create table public.%s (%s);\n' % (t, ', '.join('"%s" %s' % (c, typ(t, c, k)) for c, k in cols.items()))
PG(ddl)
PG(SRC); PG(SRC); ok(True, 'the file runs, and runs a second time')
if NEWF != SQLF: PG(NEW); PG(NEW); ok(True, 'the newest version of the function runs too, twice: ' + os.path.basename(NEWF))
for f in sorted(glob.glob(os.path.join(ROOT, 'sql', '*.sql'))):   # the rows that later versions add
    for x in re.findall(r"insert into public\.lc164_list[^;]*;", open(f, encoding='utf8').read()): PG(x)
A, B, C = '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000c'
P = {'A': dict(u=A, e='anna@x.be', d='d-anna0000001', t='tokAAAAAAAA1'), 'B': dict(u=B, e='bob@x.be', d='d-bob00000001', t='tokBBBBBBBB1')}
q = lambda v: "'%s'" % v
fill = "insert into auth.users values ('%s','Anna@x.be'), ('%s','bob@x.be'), ('%s','kyenzo@x.be'); insert into public.admin_users (user_id) values ('%s');" % (A, B, C, C)
for w in P.values():
    fill += "insert into public.lc126_invites (token, claimed_uid, claimed_email, opened_device) values (%s,%s,%s,%s);" % tuple(q(w[k]) for k in 'tued')
    for t, c, k, a in LIST:
        if t != 'lc126_invites': fill += 'insert into public.%s ("%s") values (%s);' % (t, c, q(w[k]))
PG(fill)
L = "11111111-1111-1111-1111-1111111111%s"
PG("""insert into public.lc65_posts (id, user_id) values (901, '%(A)s'), (902, '%(B)s'); insert into public.lc65_likes (kind, ref, user_id) values ('p', 901, '%(B)s'), ('p', 902, '%(B)s');
insert into public.lc65_comments (id, post_id, user_id) values (911, 902, '%(A)s'); insert into public.lc65_likes (kind, ref, user_id) values ('c', 911, '%(B)s');
insert into public.lc72_land_items (id, kind, name) values (1, 'proof', 'Anna'), (2, 'proof', 'Bob'), (3, 'love', 'Igor'); insert into public.lc148_proof (uid, item_id) values ('%(A)s', 1), ('%(B)s', 2);
insert into public.lc73_tribes (id, name, owner) values (1, 'mine alone', '%(A)s'), (2, 'with Bob', '%(A)s'); insert into public.lc73_tribe_members (tribe_id, user_id, joined_at) values (1, '%(A)s', '1'), (2, '%(A)s', '1'), (2, '%(B)s', '2');
insert into public.smm_leads (id, source, app_email, display_name) values ('%(l1)s', 'app_link', '', 'anna_chess'), ('%(l2)s', 'dm_sync', 'Anna@x.be', 'Anna IG'), ('%(l3)s', 'app_link', 'bob@x.be', 'bob');
update public.lc126_invites set lead_id = '%(l1)s' where token = 'tokAAAAAAAA1'; update public.lc126_invites set lead_id = '%(l3)s' where token = 'tokBBBBBBBB1';
insert into public.smm_funnel (key, token, lead_id, email) values ('inv:a', 'tokAAAAAAAA1', null, null), ('lead:2', null, '%(l2)s', 'anna@x.be');
insert into public.lc151_students (id, uid, email, device, partner) values (1, '%(A)s', 'anna@x.be', 'd-anna0000001', 'jan'), (2, '%(B)s', 'bob@x.be', 'd-bob00000001', 'jan');
insert into public.lc7_members (id, email) values ('%(m1)s', 'anna@x.be'), ('%(m2)s', 'bob@x.be'); insert into public.lc14_keys (id, issued_to) values ('1', '%(m1)s');
insert into public.lc141_consent (device, uid) values ('d-anna0000001', '%(B)s'); insert into public.lc30_attribution (device, email) values ('d-anna0000001', 'bob@x.be');
insert into public.licenses (email) values ('anna@x.be'); insert into public.lc45_payment_events (email) values ('anna@x.be'); insert into public.lc99_consents (email) values ('anna@x.be'); insert into public.lc100_withdrawals (email) values ('anna@x.be');
insert into public.lc73_trials (email) values ('anna@x.be'); insert into public.lc155_claims (email) values ('anna@x.be'); insert into public.lc70_orders (email) values ('anna@x.be'); insert into public.lc36_token_credits (email, tokens) values ('anna@x.be', 100);
insert into public.lc36_deletion_requests (id, email, status) values (1, 'anna@x.be', 'open'), (2, 'bob@x.be', 'open'); insert into public.lc8_member_state (id) values ('%(m1)s'), ('%(m2)s');"""
   % dict(A=A, B=B, l1=L % 'a1', l2=L % 'a2', l3=L % 'a3', m1=L % 'b1', m2=L % 'b2'))
J = lambda s: json.loads(s)
def count(w, skip=()):
    return {(t, c): int(PG('select count(*) from public.%s where lower("%s"::text) = lower(%s)' % (t, c, q(P[w][k])))) for t, c, k, a in LIST if (t, c) not in skip}

print('--- who may call what')
ok(PG("select public._lc164_wipe(null, 'bob@x.be', null)", role='anon', fail=True) and PG("select public._lc164_wipe(null, 'bob@x.be', null)", A, role='authenticated', fail=True), 'nobody can call the wipe itself')
ok(PG("select public.lc36_admin_delete_by_email('bob@x.be')", role='anon', fail=True) and PG("select public.lc36_admin_delete_by_email('bob@x.be')", A, role='authenticated', fail=True), "a member cannot delete somebody else")
ok(J(PG("select public.lc164_delete_me('d-anna0000001', 'yes')", A, 'anna@x.be'))['error'] == 'confirm', 'the word DELETE is needed')
ok(J(PG("select public.lc164_delete_me('d-anna0000001', 'DELETE')", C, 'kyenzo@x.be', admin=True))['error'] == 'owner', "the owner's own account cannot be deleted by accident")

print('--- something refuses')
PG("create function public.no() returns trigger language plpgsql as $$ begin raise exception 'locked'; end $$; create trigger t before delete on public.lc73_hub for each row execute function public.no();")
r = J(PG("select public.lc164_delete_me('d-anna0000001', 'DELETE')", A, 'anna@x.be'))
ok(r['ok'] is False and r['failed'] == 1 and PG("select count(*) from auth.users where id = '%s'" % A) == '1', 'one table refuses: it says so and the login stays, so it can be tried again')
PG("drop trigger t on public.lc73_hub")

print('--- Anna deletes her account')
r = J(PG("select public.lc164_delete_me('d-anna0000001', 'DELETE')", A, 'anna@x.be', role='authenticated'))
ok(r['ok'] is True and r['login'] is True, 'it says done: %s' % r)
a = count('A'); shared = {('lc141_consent', 'device'): 1, ('lc30_attribution', 'device'): 1}
rest = {k: v for k, v in a.items() if v != shared.get(k, 0)}
ok(not rest, 'nothing of her is left in %d places' % len(a) + (': LEFT %s' % rest if rest else ''))
ok(all(a[k] == 1 for k in shared), 'a row of somebody else on the same device stays')
b = count('B'); gone = {k: v for k, v in b.items() if v < 1}
ok(not gone, 'Bob keeps everything' + (': GONE %s' % gone if gone else ''))
ok(PG("select count(*) from auth.users where id = '%s'" % A) == '0' and PG("select count(*) from auth.users") == '2', 'her login is gone, the others stay')
ok(PG("select string_agg(name, ',' order by id) from public.lc72_land_items") == 'Bob,Igor', 'her card on the landing page is gone')
ok(PG("select count(*) from public.lc65_likes where ref in (901, 911)") == '0' and PG("select count(*) from public.lc65_likes where ref = 902") == '1', 'the likes on her posts and comments too')
ok(PG("select string_agg(name || ':' || (owner = '%s')::text, ',') from public.lc73_tribes where id < 10" % B) == 'with Bob:true', 'her tribe goes on with the next member; the one she was alone in is gone')
ok(PG("select string_agg(display_name || ':' || coalesce(app_email, '-'), ',' order by display_name) from public.smm_leads") == 'Anna IG:-,bob:bob@x.be', "the lead the app made is gone; Kyenzo's own Instagram chat only loses the link to the app")
ok(PG("select count(*) || '/' || count(token) || '/' || count(email) from public.smm_funnel") == '1/0/0', 'the funnel keeps its numbers, not her e-mail or link')
ok(PG("select coalesce(uid::text, '-') || coalesce(email, '-') || partner from public.lc151_students where id = 1") == '--jan' and PG("select email from public.lc151_students where id = 2") == 'bob@x.be', "the partner's count stays, without her name")
ok(PG("select count(*) from public.lc7_members") == '1' and PG("select coalesce(issued_to::text, 'none') from public.lc14_keys where id = '1'") == 'none' and PG("select count(*) from public.lc8_member_state") == '1', 'the member row and its cloud copy too')
kept = PG("select concat_ws(',', (select count(*) from public.licenses), (select count(*) from public.lc45_payment_events), (select count(*) from public.lc99_consents), (select count(*) from public.lc100_withdrawals), (select count(*) from public.lc73_trials), (select count(*) from public.lc155_claims), (select count(*) from public.lc70_orders), (select count(*) from public.lc36_token_credits))")
ok(kept == '1,1,1,1,1,1,1,1', 'payments, licences, consents and "had a trial" stay (%s)' % kept)
ok(PG("select string_agg(status, ',' order by id) from public.lc36_deletion_requests") == 'done,open', 'an open request of hers is closed')

print('--- a guest, an old cached app, the owner')
PG("insert into public.lc147_games (device, uid) values ('d-guest000001', null), ('d-guest000001', '%s'); insert into public.lc94_funnel (aid, step) values ('d-guest000001', 'landing'); insert into public.lc126_invites (token, opened_device) values ('tokGUEST0001', 'd-guest000001'); insert into public.lc129_guest (token, body) values ('tokGUEST0001', 'hello');" % B)
r = J(PG("select public.lc164_delete_me('d-guest000001', 'delete')", role='anon'))
ok(r['ok'] and r['login'] is False and PG("select count(*) from public.lc147_games where device = 'd-guest000001'") == '1' and PG("select count(*) from public.lc129_guest where token = 'tokGUEST0001'") == '0' and PG("select count(*) from public.lc94_funnel where aid = 'd-guest000001'") == '0', 'someone who never signed in: this device, the guest chat, not the account that also used it')
ok(J(PG("select public.lc164_delete_me('', 'DELETE')", role='anon'))['error'] == 'device', 'no device, nothing to delete')
for i in range(5): r = J(PG("select public.lc164_delete_me('d-guest000001', 'DELETE')", role='anon'))
ok(r.get('error') == 'rate_limited', 'at most 5 times a day per device')
PG("insert into auth.users values ('00000000-0000-0000-0000-0000000000dd', 'dina@x.be'); insert into public.lc72_msgs (user_id, body) values ('00000000-0000-0000-0000-0000000000dd', 'x')")
r = J(PG("select public.lc36_delete_login()", '00000000-0000-0000-0000-0000000000dd', 'dina@x.be', role='authenticated'))
ok(r == {'ok': True} and PG("select count(*) from public.lc72_msgs where user_id = '00000000-0000-0000-0000-0000000000dd'") == '0', 'an app from before 9.126.0 deletes the same things and gets the answer it knows')
ok(J(PG("select public.lc36_delete_login()"))['error'] == 'sign_in', 'and still says when nobody is signed in')
r = J(PG("select public.lc36_admin_delete_by_email('Bob@x.be')", C, 'kyenzo@x.be', admin=True, role='authenticated'))
b = count('B'); rest = {k: v for k, v in b.items() if v and k not in {('lc141_consent', 'device'), ('lc30_attribution', 'device')} and dict((x[:2], x[2]) for x in LIST)[k] in 'uet'}
ok(r['ok'] and r['login_deleted'] == 1 and not rest, 'the owner handles a request from the web page by e-mail: account, links and login gone' + (': LEFT %s' % rest if rest else ''))
ok(J(PG("select public.lc36_admin_delete_by_email('kyenzo@x.be')", C, 'kyenzo@x.be', admin=True))['error'] == 'owner', 'but never his own')
print('\n%d passed, %d failed' % (npass, nfail)); raise SystemExit(1 if nfail else 0)
