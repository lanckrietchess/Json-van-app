#!/usr/bin/env python3
"""PostgreSQL test for sql/20261227100000_lc176_site.sql (LC176: the web address in one place), on the real chain of tests/lc140_sql.test.py: before the move every
link is letter for letter what it was, after lc176_move every link the database makes uses the new address, a second call changes nothing, only the owner moves it,
and only to an address of ours. Run: python3 tests/lc176_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc140_sql.test.py')).read()
setup = src[:src.index('# ================= 1. settings =================')].replace("\"DB = 'lc140'\"", "\"DB = 'lc176'\"").replace("__name__': 'lc140'", "__name__': 'lc176'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc140_sql.test.py'), '__name__': 'lc176'}
exec(compile(setup, 'lc140-setup', 'exec'), g)
H = g['g']; apply, S, q, PG, ok, OWN, U1 = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1'])
OLD, NEW = 'https://lanckrietchesstrainerhub.vercel.app', 'https://lanckrietchess.com'
apply('live setting', """create table if not exists public.lc7_cfg (k text primary key, v jsonb); insert into public.lc7_cfg (k, v) values ('app_url', to_jsonb('%s/'::text)) on conflict (k) do update set v = excluded.v;""" % OLD)
CALLS = ["_lc136_general_url('tiktok')", "_lc126_url('tok', 'tom', 'lichess')", "_lc126_url('tok', '', '')", "_smm_general_link('facebook')", "_smm_general_link('tiktok')", "_smm_general_link('instagram')", "_lc136_url('tok', 'instagram', 'tom', 'lichess')", "_lc136_url('tok', 'facebook', 'x y', '')"]
before = [PG('select public.' + c) for c in CALLS]; ok(all(b.startswith(OLD) for b in before), 'the links before')
apply('lc176', S('20261227100000_lc176_site.sql')); apply('lc176 again', S('20261227100000_lc176_site.sql'))
raw = S('20261227100000_lc176_site.sql').lower(); ok(not any(w in raw for w in ['delete', 'drop ', 'truncate']), 'nothing in it takes data away')
ok([PG('select public.' + c) for c in CALLS] == before, 'every link is letter for letter the same until the move')
PG("update public.smm_workspaces set settings = settings || jsonb_build_object('offer_link', '%s/buy/pro', 'roadmap_link', '%s/app.html#roadmap')" % (OLD, OLD)); PG("update public.lc129_triggers set link_href = '%s/kids' where word = 'KIDS'" % OLD)
r = q('select public.lc176_site()'); ok(r and r['site'] == OLD, 'the app may ask which address is ours')
def move(uid, site): return q("select public.lc176_move('%s')" % site, uid) or {}
ok(move(U1, NEW).get('reason') == 'not_admin', 'a member cannot move it'); ok(move(OWN, 'https://evil.example').get('reason') == 'not_ours', 'only an address of ours')
m = move(OWN, NEW + '/'); ok(m.get('ok') and m['site'] == NEW and m['was'] == OLD and m['workspaces'] >= 1 and m['words'] == 1, 'the owner moves it: ' + json.dumps(m))
ok([PG('select public.' + c) for c in CALLS] == [b.replace(OLD, NEW) for b in before], 'every link uses the new address')
ok(str(PG("select count(*) from public.smm_workspaces where settings::text like '%vercel.app%'")) == '0' and PG("select link_href from public.lc129_triggers where word = 'KIDS'") == NEW + '/kids', 'the stored links too')
m = move(OWN, NEW); ok(m.get('ok') and m['workspaces'] == 0 and m['words'] == 0, 'a second call changes nothing')
m = move(OWN, OLD); ok(m.get('ok') and [PG('select public.' + c) for c in CALLS] == before, 'and back, when something is wrong with the domain')
ok(PG("select has_function_privilege('anon', 'public._lc_site()', 'execute')") in ('f', 'false', ''), 'the inside function is not for the page')
PG("update public.lc7_cfg set v = '\"javascript:alert(1)\"'::jsonb where k = 'app_url'"); ok(PG('select public._lc_site()') == OLD, 'a broken setting falls back to the address that works')
print('%d passed, %d failed' % (H['P'], H['F'])); raise SystemExit(1 if H['F'] else 0)
