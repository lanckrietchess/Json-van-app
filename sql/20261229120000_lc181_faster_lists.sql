-- LC181 (9.130.0, found on 25 Dec 2026 in the database's own log): the lists around Kyenzo's own games took 1 to 3.4 seconds each, and a visitor without an
-- account is cut off after 3. So "By opening" stayed empty for guests, the MSPC trainer opened slowly, and once a day the first visitor of the offer page waited
-- almost 3 seconds while the server counted the games. Same answers as before (python3 tests/lc181_sql.test.py compares old and new), read from one index.
--   1. master_puzzles_pick: everything the lists choose on, so the wide rows (board, lines, evaluations) are only read for the positions that are really shown.
--   2. mg_openings, mg_tiers, mg_puzzles, mg_daily, mg_examples: choose first, then fetch.
--   3. _lc155_counts() never counts while somebody waits: a nightly job does (03:23 UTC).
-- Safe to run more than once. Run after 20261118150000_lc95_master_games.sql, 20261118170000_lc96_mspc_learn.sql and the LC155 files.

create index if not exists master_puzzles_pick on public.master_puzzles (kind, tier, phase, eco) include (id, side, featured, end_time) where not hidden;

create or replace function public.mg_openings(p_color text default null, p_min int default 5)
returns table (eco text, opening text, color char, games bigint, score numeric, acc numeric, puzzles bigint, mistakes bigint)
language sql stable set search_path = public as $$
  with pz as (select p.eco, p.side, count(*) filter (where p.kind in ('brilliant','great','punish')) as good, count(*) filter (where p.kind in ('blunder','mistake','missed')) as bad
    from public.master_puzzles p where not p.hidden group by p.eco, p.side)
  select g.eco, min(g.opening), g.color, count(*),
    round(avg(case g.result when 'win' then 1 when 'draw' then 0.5 else 0 end) * 100, 1),
    round(avg(g.acc_me), 1), coalesce(max(pz.good), 0), coalesce(max(pz.bad), 0)
  from public.my_master_games g left join pz on pz.eco = g.eco and pz.side = g.color
  where g.eco <> '' and (p_color is null or g.color = p_color)
  group by g.eco, g.color having count(*) >= coalesce(p_min, 5)
  order by count(*) desc, g.eco, g.color
$$;

create or replace function public.mg_tiers()
returns table (tier text, games bigint, acc numeric, blunders_per_game numeric, mistakes_per_game numeric, score numeric, first_game timestamptz, last_game timestamptz, puzzles bigint)
language sql stable set search_path = public as $$
  with pz as (select p.tier, count(*) as n from public.master_puzzles p where not p.hidden group by p.tier)
  select g.tier, count(*), round(avg(g.acc_me), 1), round(avg(g.blunder), 2), round(avg(g.mistake), 2),
    round(avg(case g.result when 'win' then 1 when 'draw' then 0.5 else 0 end) * 100, 1), min(g.end_time), max(g.end_time), coalesce(max(pz.n), 0)
  from public.my_master_games g left join pz on pz.tier = g.tier group by g.tier
  order by min(g.my_rating)
$$;

-- the same order as before; positions that tie (two moments of one game, no seed) now always come in the same order, so a next page never repeats one
create or replace function public.mg_puzzles(p_kinds text[] default array['brilliant','great','punish'], p_tier text default null, p_phase text default null, p_eco text default null,
  p_limit int default 20, p_offset int default 0, p_seed text default null)
returns setof public.master_puzzles language sql stable set search_path = public as $$
  select p.* from (
    select k.id, k.featured, case when p_seed is null then null else md5(k.id || p_seed) end as s, k.end_time
    from public.master_puzzles k
    where not k.hidden and k.kind = any(p_kinds) and (p_tier is null or k.tier = p_tier) and (p_phase is null or k.phase = p_phase) and (p_eco is null or k.eco like p_eco || '%')
    order by k.featured desc, case when p_seed is null then null else md5(k.id || p_seed) end, k.end_time desc, k.id
    limit least(greatest(coalesce(p_limit, 20), 1), 100) offset greatest(coalesce(p_offset, 0), 0)
  ) x join public.master_puzzles p on p.id = x.id
  order by x.featured desc, x.s, x.end_time desc, x.id
$$;

create or replace function public.mg_daily(p_n int default 3, p_day date default ((now() at time zone 'utc')::date))
returns setof public.master_puzzles language sql stable set search_path = public as $$
  select p.* from (
    select k.id, md5(k.id || p_day::text) as s from public.master_puzzles k where not k.hidden and k.kind in ('brilliant','great','punish')
    order by md5(k.id || p_day::text) limit least(greatest(coalesce(p_n, 3), 1), 10)
  ) x join public.master_puzzles p on p.id = x.id order by x.s
$$;

create or replace function public.mg_examples(p_n int default 8)
returns table (cat text, id text, kind text, fen text, side char, played text, played_san text, best text, best_san text, solution text[], line text[], prev text, prev_fen text,
  eval_before int, eval_after int, gap numeric, my_rating int, tier text, eco text, opening text, phase text, tags text[], game_id text, time_class text, end_time timestamptz)
language sql stable set search_path = public as $$
  with c as (
    select p.id, p.my_rating, p.featured, p.gap, p.end_time,
      case
        when p.kind = 'brilliant' then 'brilliant'
        when p.phase = 'endgame' and p.kind in ('great', 'punish') then 'endgame'
        when p.kind = 'great' and coalesce(p.eval_before, 0) <= -60 then 'defence'
        when p.kind in ('great', 'punish') and p.tags && array['check', 'capture'] then 'tactic'
        when p.kind = 'great' and not (p.tags && array['check', 'capture']) and coalesce(p.played_san, '') not like 'K%' and abs(coalesce(p.eval_before, 0)) <= 120 and coalesce(p.eval_after, 0) - coalesce(p.eval_before, 0) < 150 then 'plan'
        when p.kind in ('great', 'punish') and not (p.tags && array['check', 'capture']) and coalesce(p.played_san, '') not like 'K%' then 'quiet'
      end as cat
    from public.master_puzzles p
    where not p.hidden and p.kind in ('brilliant', 'great', 'punish') and array_length(p.solution, 1) >= 1
      -- hard to find, not just the last blow: the game is still open (no mate on the board, not already +3.5), and not a recapture
      and abs(coalesce(p.eval_before, 0)) <= 350
      and not (p.prev is not null and substr(p.played, 3, 2) = substr(p.prev, 3, 2))
  ), r as (
    select c.id, c.cat, row_number() over (partition by c.cat order by (c.my_rating >= 1600) desc, c.featured desc, coalesce(c.gap, 0) desc, c.end_time desc, c.id) as rn
    from c where c.cat is not null
  )
  select r.cat, p.id, p.kind, p.fen, p.side, p.played, p.played_san, p.best, p.best_san, p.solution, p.line, p.prev, p.prev_fen,
    p.eval_before, p.eval_after, p.gap, p.my_rating, p.tier, p.eco, p.opening, p.phase, p.tags, p.game_id, p.time_class, p.end_time
  from r join public.master_puzzles p on p.id = r.id where r.rn <= least(greatest(coalesce(p_n, 8), 1), 30)
  order by r.cat, r.rn
$$;

-- the numbers on the offer page ("6,208 example games")
create or replace function public._lc181_count() returns jsonb language plpgsql security definer set search_path = public as $$
declare v jsonb := '{}'::jsonb;
begin
  if to_regclass('public.my_master_games') is not null and to_regclass('public.master_puzzles') is not null then
    execute $q$select jsonb_build_object('games', (select count(*) from public.my_master_games), 'positions', count(*),
      'mg_games', count(distinct game_id) filter (where phase = 'middlegame'), 'eg_games', count(distinct game_id) filter (where phase = 'endgame'),
      'op_games', count(distinct game_id) filter (where phase = 'opening')) from public.master_puzzles$q$ into v;
  end if;
  insert into public.lc155_cfg (k, v, updated_at) values ('counts', v, now()) on conflict (k) do update set v = excluded.v, updated_at = now();
  return v;
end $$;
create or replace function public._lc155_counts() returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.lc155_cfg;
begin
  select * into r from public.lc155_cfg where k = 'counts';
  if r.k is not null then return r.v; end if;          -- the nightly job keeps it fresh; nobody waits for a count
  return public._lc181_count();
end $$;
do $g$ begin
  revoke all on function public._lc181_count() from public, anon, authenticated;
  revoke all on function public._lc155_counts() from public, anon, authenticated;
end $g$;
do $c$ begin perform cron.schedule('lc181-counts', '23 3 * * *', 'select public._lc181_count()'); exception when others then raise notice 'cron: %', sqlerrm; end $c$;
