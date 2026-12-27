-- LC202 (9.136.0, 27 Dec 2026): student moments in the Creator Studio.
-- On 26 Dec Kyenzo got no student games in his Studio. The data was all there (183 games, 509 moments): his own games were being read again in the background after the move
-- to lanckrietchess.com, that work took the engine away from the Studio's check again and again, and every moment that could not be checked was put away for good.
-- The app no longer does that (Engine: opts.low; LC79 studentMoment). Here:
-- 1. a moment that Stockfish confirmed already is given first;
-- 2. the same moment comes once: a player who opened the app on the old address and on lanckrietchess.com sent the same games twice (the device is new there).
--    The newest copy counts, and when one copy was used or put away, the others stay away too.
-- Run after 20261218100000_lc149_student_motd_friends.sql. Test: python3 tests/lc202_sql.test.py

create index if not exists lc147_moments_same on public.lc147_moments (fen, san);

-- how many are waiting: every moment once
create or replace function public._lc202_waiting() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('good', count(*) filter (where kind = 'good'), 'bad', count(*) filter (where kind = 'bad')) from (
    select kind, fen, san from public.lc147_moments group by kind, fen, san having not bool_or(hidden) and bool_and(used_at is null)) x
$$;
revoke all on function public._lc202_waiting() from public, anon, authenticated;

create or replace function public.lc147_pick(p_kind text, p_buyers_first boolean, p_exclude_used boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare r record; nm text;
begin
  perform public._lc_require_admin();
  select * into r from (
    select m.*, g.pgn, g.color, g.rating, g.opening, g.site, g.result, g.played_at,
      public._lc147_buyer(public._lc147_email(g.uid, g.token)) as buyer
    from public.lc147_moments m join public.lc147_games g on g.id = m.game_id
    where m.kind = case when p_kind = 'good' then 'good' else 'bad' end and not m.hidden
      and (not coalesce(p_exclude_used, true) or m.used_at is null)
      and not exists (select 1 from public.lc147_moments d where d.fen = m.fen and d.san = m.san and d.kind = m.kind and d.id <> m.id
        and (d.hidden or (coalesce(p_exclude_used, true) and d.used_at is not null) or d.id > m.id))
    order by (coalesce(m.cls, '') <> '') desc, m.created_at desc limit 600) x
  -- a good move that Stockfish confirmed already comes first (the Studio shows it at once), then the buyers, then the rest
  order by case when x.kind = 'good' and coalesce(x.cls, '') <> '' then 0 else 1 end,
    case when coalesce(p_buyers_first, true) and x.buyer is not null then 0 else 1 end,
    case when x.kind = 'bad' then -x.loss else 0 end, random()
  limit 1;
  if r.id is null then return jsonb_build_object('ok', true, 'empty', true,
    'counts', public._lc202_waiting()); end if;
  -- a mistake never carries a name; a good move only when it is a confirmed great / brilliant AND the student allows it
  nm := case when r.kind = 'good' then public._lc149_name(r.game_id) end;
  return jsonb_build_object('ok', true, 'id', r.id, 'kind', r.kind, 'cls', r.cls, 'ply', r.ply, 'fen', r.fen, 'san', r.san, 'best', r.best, 'loss', r.loss, 'k', r.letter, 'phase', r.phase,
    'pgn', r.pgn, 'color', r.color, 'rating', r.rating, 'opening', r.opening,
    'name', case when r.cls in ('great', 'brilliant') then nm end,
    'name_ok', r.kind = 'good' and nm is not null, 'name_allowed', nm is not null,
    'site', r.site, 'result', r.result, 'played_at', r.played_at, 'buyer', r.buyer,
    'counts', public._lc202_waiting());
end $$;

revoke all on function public.lc147_pick(text, boolean, boolean) from public, anon;
grant execute on function public.lc147_pick(text, boolean, boolean) to authenticated;
