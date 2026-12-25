#!/usr/bin/env python3
"""PostgreSQL test for sql/20261227110000_lc177_errors.sql (LC177: what breaks on the players' phones): anybody may tell (at most 5 a call, 20 a day per device), names, mail
addresses, keys and parameters never reach the table, only the owner reads it, his own devices are counted apart, and the table itself is closed.
Run: python3 tests/lc177_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc140_sql.test.py')).read()
setup = src[:src.index('# ================= 1. settings =================')].replace("\"DB = 'lc140'\"", "\"DB = 'lc177'\"").replace("__name__': 'lc140'", "__name__': 'lc177'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc140_sql.test.py'), '__name__': 'lc177'}
exec(compile(setup, 'lc140-setup', 'exec'), g)
H = g['g']; apply, S, q, PG, ok, OWN, U1 = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1'])
apply('excluded', "create table if not exists public.lc94_excluded (aid text primary key, why text not null default 'owner', at timestamptz not null default now());")
apply('lc177', S('20261227110000_lc177_errors.sql')); apply('lc177 again', S('20261227110000_lc177_errors.sql'))
raw = S('20261227110000_lc177_errors.sql').lower(); ok(not any(w in raw for w in ['delete', 'drop ', 'truncate']), 'nothing in it takes data away')
def tell(dev, errs, build='9.129.0'):
    p = {'a': dev, 'b': build, 'u': 'Mozilla/5.0 (Linux; Android 14) Chrome/120', 'l': 'en-GB', 'i': True, 'e': errs}
    return q("select public.lc177_err('%s'::jsonb)" % json.dumps(p).replace("'", "''")) or {}
E1 = {'k': 'js', 'm': "TypeError: Cannot read properties of null (reading 'fen')", 's': 'app.html:812', 'w': 'at go (https://lanckrietchess.com/app.html?u=anna&inv=SECRET:812:3)', 'r': 'trim'}
ok(tell('d1', [E1]).get('n') == 1, 'anybody may tell'); ok(tell('d2', [E1]).get('n') == 1 and tell('d3', [E1], '9.130.0').get('n') == 1, 'more devices')
ok('SECRET' not in str(PG("select string_agg(stack, ' ') from public.lc177_errors")) and 'anna' not in str(PG("select string_agg(stack, ' ') from public.lc177_errors")), 'no parameters of an address')
tell('d4', [{'k': 'weird', 'm': 'mail to tom@example.com with eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.abcdef', 'r': '../x y'}]); row = PG("select kind || '|' || msg || '|' || route from public.lc177_errors where aid = 'd4'")
ok(row == 'js|mail to [mail] with [key]|xy', 'no mail address, no key, a clean page name: ' + str(row))
ok(tell('d5', [dict(E1, m='number %d is wrong' % i) for i in range(9)]).get('n') == 5, 'at most five a call')
for i in range(6): tell('d6', [dict(E1, m='run %d %d' % (i, k)) for k in range(5)])
ok(int(PG("select count(*) from public.lc177_errors where aid = 'd6'")) == 20, 'at most twenty a day per device'); ok(tell('d7', []).get('n') == 0 and tell('d7', 'x').get('ok') is False, 'nothing in it: nothing kept')
ok((q('select public.lc177_list(7)', U1) or {}).get('error') == 'not_owner', 'a member does not read them')
PG("insert into public.lc94_excluded (aid) values ('d3')"); r = q('select public.lc177_list(7)', OWN) or {}; f = (r.get('rows') or [{}])[0]
ok(r.get('ok') and f.get('msg', '').startswith('TypeError') and f['people'] == 2 and f['n'] == 3 and f['mine'] is True and sorted(f['builds']) == ['9.129.0', '9.130.0'] and f['routes'] == ['trim'], 'the owner sees one line per error, his own device apart: ' + json.dumps({k: f.get(k) for k in ('people', 'n', 'mine', 'builds')}))
ok(PG("select has_table_privilege('anon', 'public.lc177_errors', 'select')") in ('f', 'false', '') and PG("select has_function_privilege('anon', 'public.lc177_list(int)', 'execute')") in ('f', 'false', ''), 'the table and the list are closed for the page')
apply('months', "create table if not exists public.lc174_months (uid uuid primary key, goal text not null default '');"); apply('lc178', S('20261228100000_lc178_tidy.sql')); apply('lc178 again', S('20261228100000_lc178_tidy.sql'))
PG("insert into public.lc174_months (uid) values ('%s'), ('00000000-0000-4000-8000-00000000dead') on conflict do nothing" % U1); PG("insert into public.lc177_errors (aid, msg, at) values ('old', 'an old error', now() - interval '61 days')")
n = int(PG('select count(*) from public.lc177_errors')); PG('select public._lc178_tidy()'); ok(int(PG('select count(*) from public.lc177_errors')) == n - 1 and PG('select string_agg(uid::text, $$,$$) from public.lc174_months') == U1, 'the nightly tidy: errors after 60 days, the month of an account that is gone, nothing else')
ok(PG("select has_function_privilege('authenticated', 'public._lc178_tidy()', 'execute')") in ('f', 'false', ''), 'nobody can call the tidy')
print('%d passed, %d failed' % (H['P'], H['F'])); raise SystemExit(1 if H['F'] else 0)
