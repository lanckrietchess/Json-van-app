#!/usr/bin/env python3
"""PostgreSQL test for sql/20270105100000_lc200_race_seasons.sql (LC200, 9.138.0), on the chain of tests/lc191_sql.test.py.
The Elo race in seasons: the dates (1 April, 1 July, 1 October, 1 January, on the clock of Brussels, summer time included), nothing rolls too early or while the race is
off, who raced is kept and starts again empty, one tap to join again, the prize of season 1 stays 3 months and the next ones are 1, a missed season is caught up, the
owner's list and the winner, who may call what, and taking an account away takes the old seasons along.
Run: python3 tests/lc200_sql.test.py (needs a local PostgreSQL 16)."""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc191_sql.test.py'), encoding='utf-8').read()
g = {'__file__': os.path.join(ROOT, 'tests', 'lc191_sql.test.py'), '__name__': 'lc200'}
exec(compile(src[:src.index('# ================= 1. a fair price')].replace("'lc191')", "'lc200')", 1).replace("replace(\"DB = 'lc155'\", \"DB = 'lc191'\")", "replace(\"DB = 'lc155'\", \"DB = 'lc200'\")"), 'lc191-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, U1, U2, jl, mail = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1', 'U2', 'jl', 'mail'])
apply('prefs', "create table if not exists public.lc117_prefs (user_id uuid primary key, lang text not null default 'en' check (lang in ('en', 'tr')), updated_at timestamptz not null default now());")
F = '20270105100000_lc200_race_seasons.sql'; apply('lc200', S(F)); apply('lc200 again', S(F))
nx = lambda d: PG("select to_char(public._lc200_next('%s'::timestamptz) at time zone 'Europe/Brussels', 'YYYY-MM-DD HH24:MI')" % d)
ok([nx('2027-02-01T00:00:00+01'), nx('2027-04-01T00:00:00+02'), nx('2027-07-01T00:00:00+02'), nx('2027-10-01T00:00:00+02'), nx('2028-01-01T00:00:00+01'), nx('2028-04-01T00:00:00+02')] ==
   ['2027-04-01 00:00', '2027-07-01 00:00', '2027-10-01 00:00', '2028-01-01 00:00', '2028-04-01 00:00', '2028-07-01 00:00'], 'two months after 1 February, then every three months, always at midnight in Brussels')
yes = lambda v: v in (True, 't', 'true')
cfg = lambda k: PG("select v->>'%s' from public.lc155_cfg where k = 'offer'" % k)
put = lambda **k: PG("update public.lc155_cfg set v = v || '%s'::jsonb where k = 'offer'" % __import__('json').dumps(k))
gw = lambda u=None: (q('select public.lc155_state()', u) if u else jl(PG("select public.lc155_state()::text")))['gw']
roll = lambda: jl(PG('select public.lc200_roll()::text'))
join = lambda u, n, site='chesscom': q("select public.lc155_race_join('', '%s', '%s', 'device-%s')" % (site, n, n), u)
q("select public.lc155_save('{\"gw_on\": true}')", OWN); PG("update public.lc155_cfg set v = v || jsonb_build_object('gw_ends', now() + interval '5 days') where k = 'offer'")
s = gw(U1); ok((s['on'], s['season'], s['months'], s['goes_on'], s['last'], s['race']) == (True, 1, 3, True, None, None), 'season 1: 3 months of Pro, nobody raced before: %s' % s)
ok(join(U1, 'alice')['ok'] and join(U2, 'bob', 'lichess')['ok'], 'two people join'); at1 = gw(U1)['race']['at']
ok(roll()['rolled'] is False and not cfg('gw_season'), 'nothing rolls before the end')
put(gw_ends='2027-02-01T00:00:00+01:00'); PG("update public.lc155_cfg set v = v || jsonb_build_object('gw_ends', now() - interval '1 minute') where k = 'offer'")
ok(gw(U1)['on'] is False and join(U1, 'alice')['reason'] == 'closed', 'over: nobody joins any more')
put(gw_on=False); ok(roll()['rolled'] is False, 'switched off: nothing rolls'); put(gw_on=True, gw_seasons=False); ok(roll()['rolled'] is False, 'seasons off: one race and no more'); put(gw_seasons=True)
r = roll(); ok(r['rolled'] is True and r['season'] == 2 and r['closed'] == 2, 'the season closes, the next one opens: %s' % r)
s = gw(U1); ok((s['on'], s['season'], s['months'], s['race']) == (True, 2, 1, None) and s['last']['season'] == 1 and s['last']['name'] == 'alice' and s['last']['months'] == 3 and s['last']['won'] is False and s['last']['at'][:19] == at1[:19], 'season 2: one month of Pro, everybody starts empty, the page knows the old name: %s' % s)
ok(roll()['rolled'] is False and PG('select count(*) from public.lc200_race') == 2, 'an hour later: nothing twice')
ok(join(U1, 'alice')['ok'] and gw(U1)['race']['name'] == 'alice' and gw(U1)['race']['at'] > at1, 'one tap to join again, with a new start')
ok(q("select public.lc155_race_join('', 'lichess', 'bob', 'device-xx')", U1)['ok'], 'a name of the last season is free for this one')
L = q('select public.lc200_seasons()', OWN)['seasons']; ok(len(L) == 1 and L[0]['season'] == 1 and L[0]['months'] == 3 and sorted(e['name'] for e in L[0]['entries']) == ['alice', 'bob'], 'the owner sees the closed season')
ok(q("select public.lc200_won(1, '%s')" % mail(U2).upper(), OWN)['ok'] and gw(U2)['last']['won'] is True and gw(U1)['last']['won'] is False, 'he picks the winner, and only that one sees it')
ok(q("select public.lc200_won(1, '%s')" % mail(U1), OWN)['ok'] and [e['won'] for e in q('select public.lc200_seasons()', OWN)['seasons'][0]['entries']].count(True) == 1, 'one winner per season')
ok(q("select public.lc200_won(1, 'nobody@x.be')", OWN)['ok'] is False, 'an address that did not race cannot win')
# a clock that stood still for a year: the running season is found, the ones in between are skipped
PG("update public.lc155_cfg set v = v || jsonb_build_object('gw_ends', '2025-04-01T00:00:00+02:00') where k = 'offer'"); r = roll(); ok(r['rolled'] and gw(U1)['on'] and yes(PG("select (v->>'gw_from')::timestamptz <= now() and (v->>'gw_ends')::timestamptz > now() from public.lc155_cfg where k = 'offer'")), 'after a standstill the season of today runs: %s' % r)
ok(all('_error' in q(x, U1) for x in ('select public.lc200_seasons()', "select public.lc200_won(1, 'a@b.be')")), 'only the owner sees the list and picks')
t = str(PG('select public._lc141_cfg()::text')) + str(PG('select public._lc135_cfg()::text')); ok('630 Elo in 2 months' in t and '6 weeks' not in t and '355' not in t and 'from 304 to 2105 in less than 3 years' in t, 'the old numbers in the default texts are right')
ok(q("select public.lc117_lang_set('pt')", U1)['ok'] and q('select public.lc117_lang_get()', U1)['lang'] == 'pt' and q("select public.lc117_lang_set('tr')", U1)['ok'] and q('select public.lc117_lang_get()', U1)['lang'] == 'tr', 'the language of a member follows him, also Portuguese')
PG("insert into public.lc117_prefs (user_id, lang) values ('%s', 'tr') on conflict (user_id) do update set lang = 'tr', code = null" % U2); ok(q('select public.lc117_lang_get()', U2)['lang'] == 'tr', 'a choice from before stays'); ok(q("select public.lc117_lang_set('x1')", U1)['ok'] is False and '_error' in q("select public.lc117_lang_set('nl')", None, 'anon'), 'nothing else gets in')
priv = lambda f, r: PG("select has_function_privilege('%s', '%s', 'execute')" % (r, f)) in (True, 't', 'true')
ok([priv('public.lc200_roll()', x) for x in ('anon', 'authenticated')] == [False, False] and priv('public.lc155_state()', 'anon') and not priv('public.lc200_seasons()', 'anon'), 'who may call what')
ok(PG("select has_table_privilege('anon', 'public.lc200_race', 'select') or has_table_privilege('authenticated', 'public.lc200_race', 'select')") in (False, 'f', 'false'), 'the table is closed')
ok(PG("select count(*) from public.lc164_list where tbl = 'lc200_race' and k = 'e'") == 1, 'taking an account away takes the old seasons along')
import re; ok(not re.findall(r'(?i)\b(delete|drop|truncate)\b', S(F)), 'the file itself removes nothing')
T = g['g']['g']['G']; print('\n%d passed, %d failed' % (T['P'], T['F']))
raise SystemExit(1 if T['F'] else 0)
