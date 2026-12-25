#!/usr/bin/env python3
"""PostgreSQL test for sql/20261229120000_lc181_faster_lists.sql (9.130.0): the lists around Kyenzo's own games answer exactly what they answered before.
12,000 positions of 3,000 games (made up, a fixed seed) go in; every list is asked with the old functions (LC95, LC96), then with the new ones, and the answers
are compared letter by letter. Also: a hidden position stays hidden, a featured one comes first, pages never repeat a position when two of them tie, the
offer page's numbers are counted by the nightly job and never while somebody waits, and the file runs twice.
Run: python3 tests/lc181_sql.test.py (needs a local PostgreSQL 16)."""
import os, re, subprocess, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda f: open(os.path.join(ROOT, 'sql', f), encoding='utf8').read()
NEW = rd('20261229120000_lc181_faster_lists.sql'); L95 = rd('20261118150000_lc95_master_games.sql'); L96 = rd('20261118170000_lc96_mspc_learn.sql')
i = L96.index('create or replace function public.mg_examples('); EX = L96[i:L96.index('grant execute on function public.mg_examples(int)', i)]
src = open(os.path.join(ROOT, 'tests', 'lc95_sql.test.py'), encoding='utf8').read(); SETUP = src.split('SETUP = """')[1].split('""" % OWNER')[0] % '11111111-1111-1111-1111-111111111111'
def psql(args, text): return subprocess.run(['su', 'postgres', '-c', 'psql ' + args], input=text, capture_output=True, text=True)
subprocess.run(['pg_ctlcluster', '16', 'main', 'start'], capture_output=True)
psql('-q -c "drop database if exists lc181" -c "create database lc181"', '')
DATA = """
create table if not exists public.lc155_cfg(k text primary key, v jsonb not null, updated_at timestamptz not null default now());
create schema if not exists cron; create table if not exists cron.job(jobname text primary key, schedule text, command text);
create or replace function cron.schedule(a text, b text, c text) returns bigint language sql as $$ insert into cron.job values (a, b, c) on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command returning 1::bigint $$;
select setseed(0.42);
insert into public.my_master_games(id, end_time, time_class, color, my_rating, tier, result, eco, opening, plies, pgn, acc_me, blunder, mistake)
  select 'g' || n, timestamptz '2024-01-01' + n * interval '3 hours', case when random() < .5 then 'rapid' else 'blitz' end, case when random() < .5 then 'w' else 'b' end, r,
    case when r < 800 then '0-800' when r < 1200 then '800-1200' when r < 1600 then '1200-1600' else '1600-2000' end,
    (array['win','loss','draw'])[1 + floor(random() * 3)::int], case when random() < .03 then '' else (array['A40','B12','C25','D05','D30','D45','E00'])[1 + floor(random() * 7)::int] end, 'Opening ' || (n % 9), 60, '1. e4', round((60 + random() * 35)::numeric, 1), floor(random() * 4)::int, floor(random() * 4)::int
  from (select n, 300 + floor(random() * 1700)::int as r from generate_series(1, 3000) n) s;
insert into public.master_puzzles(id, game_id, ply, kind, fen, side, played, played_san, best, best_san, solution, line, prev, prev_fen, eval_before, eval_after, loss, gap, my_rating, tier, eco, opening, phase, tags, time_class, end_time, featured, hidden)
  select g.id || '-' || p, g.id, p, (array['brilliant','great','punish','missed','blunder','mistake'])[1 + floor(random() * 6)::int], '8/8/8/8/8/8/8/K1k5 w - - 0 1', g.color,
    (array['e2e4','g1f3','d1h5','e1g1'])[1 + floor(random() * 4)::int], (array['e4','Nf3','Qh5+','Kf1'])[1 + floor(random() * 4)::int], 'd2d4', 'd4', case when random() < .05 then '{}'::text[] else array['d2d4'] end, array['d2d4','d7d5'],
    case when random() < .1 then null else (array['e7e4','g8f6','a7a6'])[1 + floor(random() * 3)::int] end, null, floor(random() * 900 - 450)::int, floor(random() * 900 - 450)::int, round(random()::numeric, 3), case when random() < .1 then null else round(random()::numeric, 3) end,
    g.my_rating, g.tier, g.eco, g.opening, (array['opening','middlegame','endgame'])[1 + floor(random() * 3)::int], (array[array['check'], array['capture'], array['quiet'], '{}'::text[]])[1 + floor(random() * 4)::int:1 + floor(random() * 4)::int][1:1], g.time_class, g.end_time + p * interval '1 second',
    random() < .002, random() < .05
  from public.my_master_games g, generate_series(1, 4) p;
"""
DATA = DATA.replace("(array[array['check'], array['capture'], array['quiet'], '{}'::text[]])[1 + floor(random() * 4)::int:1 + floor(random() * 4)::int][1:1]", "case floor(random() * 4)::int when 0 then array['check'] when 1 then array['capture'] when 2 then array['quiet'] else '{}'::text[] end")
for part, name in ((SETUP, 'setup'), (L95, 'lc95'), (EX, 'mg_examples'), (DATA, 'data')):
    r = psql('-q -d lc181 -v ON_ERROR_STOP=1', part); assert r.returncode == 0, name + ': ' + r.stderr[:600]
P = F = 0
def ok(c, m):
    global P, F
    P += bool(c); F += (not c); print(('PASS ' if c else 'FAIL ') + m)
def val(sql, role=''):
    r = psql('-q -t -A -d lc181', ("set role %s; " % role if role else '') + sql); L = [x for x in r.stdout.strip().splitlines() if x.strip()]
    return (L[-1] if L else '') if not r.stderr.strip() else 'ERR ' + r.stderr.strip()[:300]
ASK = ["public.mg_openings()", "public.mg_openings('w', 1)", "public.mg_openings('b', 60)", "public.mg_tiers()", "public.mg_daily()", "public.mg_daily(10, date '2026-12-25')", "public.mg_daily(99, date '2027-01-01')",
       "public.mg_puzzles()", "public.mg_puzzles(p_seed => 'abc')", "public.mg_puzzles(p_seed => 'abc', p_offset => 20)", "public.mg_puzzles(array['blunder','mistake'], '800-1200', 'endgame', null, 8, 0, 'x')",
       "public.mg_puzzles(array['great'], null, null, 'D', 100, 0, 'y')", "public.mg_puzzles(array['great','punish'], '1600-2000', 'middlegame', 'B1', 12, 5, 'z')", "public.mg_puzzles(array['missed'], 'nothing')", "public.mg_puzzles(null)",
       "public.mg_puzzles(array['brilliant'], null, 'opening', null, 500, 0, null)", "public.mg_examples()", "public.mg_examples(1)", "public.mg_examples(30)", "public.mg_examples(400)"]
def answers():
    o = {}
    for a in ASK:   # mg_openings: the order among openings with the same number of games was never fixed, so that one is compared sorted
        sort = 'x::text' if 'openings' in a else 'n'
        o[a] = val("select coalesce(jsonb_agg(to_jsonb(x) order by %s), '[]')::text from (select row_number() over () as n, t.* from %s t) x" % ("x.games desc, x.eco, x.color" if 'openings' in a else 'x.n', a), role='anon')
        if 'openings' in a: o[a] = json.dumps([{k: v for k, v in r.items() if k != 'n'} for r in json.loads(o[a])])
    return o
OLD = answers()
ok(all(not v.startswith('ERR') for v in OLD.values()) and len(json.loads(OLD['public.mg_openings()'])) == 14 and len(json.loads(OLD['public.mg_examples(30)'])) > 100, 'the old lists answer [openings, examples]: %d, %d' % (len(json.loads(OLD['public.mg_openings()'])), len(json.loads(OLD['public.mg_examples(30)']))))
for n in (1, 2):
    r = psql('-q -d lc181 -v ON_ERROR_STOP=1', NEW); assert r.returncode == 0, 'run %d: %s' % (n, r.stderr[:600])
NOW = answers()
for a in ASK: ok(OLD[a] == NOW[a], 'the same answer: ' + a + ' (%d rows)' % len(json.loads(NOW[a])))
ok(val("select count(*) from public.mg_puzzles(p_limit => 100, p_seed => 's') where hidden") == '0' and val("select bool_and(featured) from (select * from public.mg_puzzles(array['brilliant','great','punish','missed','blunder','mistake'], null, null, null, 3, 0, 's')) x") == 't', 'hidden stays hidden, featured comes first')
val("update public.master_puzzles set end_time = timestamptz '2025-01-01'")
pages = [json.loads(val("select jsonb_agg(id)::text from public.mg_puzzles(p_limit => 50, p_offset => %d)" % (50 * i))) for i in range(6)]; flat = [x for p in pages for x in p]
ok(len(flat) == 300 and len(set(flat)) == 300, 'positions that tie: six pages, none twice')
ok('master_puzzles_pick' in psql('-q -t -A -d lc181', "vacuum analyze public.master_puzzles; set enable_seqscan = off; explain select id from public.master_puzzles where not hidden and kind in ('great','punish') and tier = '800-1200'").stdout, 'the choosing reads from the index')
# the numbers of the offer page
ok(val("select public._lc155_counts()", role='anon').startswith('ERR') and val("select public._lc181_count()", role='anon').startswith('ERR'), 'nobody outside can call the count')
a = json.loads(val("select public._lc155_counts()")); want = json.loads(val("select json_build_object('games', (select count(*) from public.my_master_games), 'positions', (select count(*) from public.master_puzzles), 'mg_games', (select count(distinct game_id) from public.master_puzzles where phase = 'middlegame'), 'eg_games', (select count(distinct game_id) from public.master_puzzles where phase = 'endgame'), 'op_games', (select count(distinct game_id) from public.master_puzzles where phase = 'opening'))"))
ok(a == want and a['games'] == 3000, 'the first time it counts, and right: ' + json.dumps(a))
val("update public.lc155_cfg set v = '{\"games\": 7}'::jsonb, updated_at = now() - interval '9 days' where k = 'counts'")
ok(json.loads(val("select public._lc155_counts()")) == {'games': 7}, 'after that a visitor gets the kept numbers, however old')
val(val("select command from cron.job where jobname = 'lc181-counts'")); ok(json.loads(val("select public._lc155_counts()")) == want, 'the nightly job counts again')
print('%d passed, %d failed' % (P, F)); raise SystemExit(1 if F else 0)
