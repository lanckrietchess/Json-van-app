#!/usr/bin/env python3
"""LC208 (9.142.0): the shared library of the Creator Studio with the signed-in account: the owner and an active partner read it and mark an item flop, fine or viral; a player,
a stopped partner and somebody without an account do not. The rows are there once, also after a second run, and a row that was changed stays changed. Run: python3 tests/lc208_sql.test.py (PostgreSQL 16)."""
import os, json, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src = open(os.path.join(ROOT, 'tests', 'lc151_sql.test.py')).read()
exec(compile(src[:src.index("# ================= 1. the owner makes a partner")].replace("DB = 'lc151'", "DB = 'lc208'"), 'lc151-setup', 'exec'))
apply('lc15 tables', """
create table if not exists public.lc15_studio_items (id uuid primary key default gen_random_uuid(), lib text not null check (lib in ('ideas','challenges','questions','play','hooks','scripts','thumbs','games','titles')),
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 24000), sort int not null default 0, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz);
create table if not exists public.lc15_studio_reports (id uuid primary key default gen_random_uuid(), item_id uuid not null references public.lc15_studio_items(id) on delete cascade, member_id uuid not null,
  outcome text not null check (outcome in ('pending','flop','fine','viral')), note text check (note is null or char_length(note) <= 200), created_at timestamptz not null default now(), resolved_at timestamptz);
alter table public.lc15_studio_items enable row level security; alter table public.lc15_studio_reports enable row level security;""")
F = S('20270110100000_lc208_studio_library.sql'); apply('lc208', F)
D = json.load(open(os.path.join(ROOT, 'data/studio-library.json'))); N = sum(len(D[k]) for k in ('hooks', 'titles', 'scripts', 'ideas', 'challenges'))
cnt = lambda: int(PG('select count(*) from public.lc15_studio_items')); ok(cnt() == N, 'every row of the source file is in the library: %d' % N)
PG("update public.lc15_studio_items set data = data || '{\"why\":\"changed by Kyenzo\"}' where lib = 'hooks' and sort = 1"); apply('lc208 again', F)
ok(cnt() == N and PG("select data ->> 'why' from public.lc15_studio_items where lib = 'hooks' and sort = 1") == 'changed by Kyenzo', 'a second run adds nothing and changes nothing')
low = F.lower(); ok(not any(w in low.split('-- rows:start')[0] for w in ('delete from', 'drop ', 'truncate', 'alter table')), 'the file only adds')
ok(subprocess.run([sys.executable, os.path.join(ROOT, 'tools/studio_library.py'), '--check'], capture_output=True).returncode == 0, 'the SQL and the PDF belong to the source file')
ok(q("select public.lc208_library()", U1) == {'ok': False, 'error': 'not_partner'}, 'a player: no library')
r = q("select public.lc208_library()", OWN); ok(r['ok'] and len(r['items']) == N and [x['sort'] for x in r['items'] if x['lib'] == 'hooks'] == list(range(1, len(D['hooks']) + 1)), 'the owner gets all of it, in its order')
ok(r['items'][0]['stats'] == {'used': 0, 'flop': 0, 'fine': 0, 'viral': 0, 'pending': 0} and r['items'][0]['mine_open'] == [], 'nothing measured yet')
ok(q("select public.lc208_library()", P1)['ok'] is False, 'before he is a partner: nothing')
s = q("""select public.lc151_partner_save('{"slug":"pete","email":"coach.pete@x.be","name":"Pete","share_pct":50}'::jsonb)""", OWN); ok(s.get('ok'), 'the owner makes a partner: %s' % s)
r = q("select public.lc208_library()", P1); ok(r['ok'] and len(r['items']) == N, 'a partner sees the same library')
h = [x for x in r['items'] if x['lib'] == 'hooks']; a, b = h[0]['id'], h[1]['id']
x = q("select public.lc208_report('%s', 'pending', null)" % a, P1); ok(x['ok'], 'he used a hook, the result comes later')
ok(q("select public.lc208_outcome('%s', 'viral', null)" % x['report_id'], OWN)['ok'] is False, 'somebody else cannot decide about his video')
ok(q("select public.lc208_outcome('%s', 'viral', '  12k views ')" % x['report_id'], P1)['ok'] and q("select public.lc208_outcome('%s', 'flop', null)" % x['report_id'], P1)['ok'] is False, 'after three days: viral, once')
ok(q("select public.lc208_report('%s', 'flop', null)" % a, OWN)['ok'] and q("select public.lc208_report('%s', 'great', null)" % a, OWN)['ok'] is False and q("select public.lc208_report('%s', 'flop', null)" % P1, OWN)['ok'] is False, 'the owner marks it too; an unknown word or item is refused')
i = [y for y in q("select public.lc208_library()", OWN)['items'] if y['id'] == a][0]; ok(i['stats'] == {'used': 2, 'flop': 1, 'fine': 0, 'viral': 1, 'pending': 0} and i['notes'] == [{'note': '12k views', 'outcome': 'viral'}], 'both see what it did for everybody: %s' % i['stats'])
ok(q("select public.lc208_report('%s', 'fine', null)" % b, U1) == {'ok': False, 'error': 'not_partner'}, 'a player marks nothing')
PG("update public.lc151_partners set active = false where slug = 'pete'"); ok(q("select public.lc208_library()", P1)['ok'] is False, 'a partner who stopped: closed')
ok('_error' in q("select public._lc208_who()", U1), 'the helper is not open to anybody')
g2 = PG("select string_agg(p.proname || ':' || has_function_privilege('anon', p.oid, 'execute'), ',' order by 1) from pg_proc p where p.proname like '%lc208%'"); ok('true' not in g2, 'nothing without an account: %s' % g2)
print('\n%d passed, %d failed' % (G['P'], G['F']))
raise SystemExit(1 if G['F'] else 0)
