-- LC206 (9.141.0, asked by Kyenzo on 1 Jan 2027): the student games he films are "vooral van personen die resultaat hebben geboekt, eerst op gewonnen Elo", and their
-- Elo and what they won stands in the picture while he records.
--   _lc206_result(who)   who = account id, conversation or device, as in lc147_games. What the rating did SINCE THEIR FIRST DAY HERE, in the kind of game they play
--                        most (rapid, blitz, bullet on one site): the middle of three games around that day against the middle of the newest three, at least
--                        five games and seven days later. Only a gain is a result; no games from before is never called "since the app".
--   lc147_pick, lc149_student_game   the same as before, with that gain first. No name: who that is stays the rule of _lc149_name.
-- Additive, runs twice without harm. Run after 20270106100000_lc202_student_moments.sql. Test: python3 tests/lc206_sql.test.py
create or replace function public._lc206_class(p_pgn text) returns text language sql immutable set search_path = public as $$
  select case when s is null then '' when s like '%/%' then 'daily' when split_part(s, '+', 1)::numeric + 40 * coalesce(nullif(split_part(s, '+', 2), '')::numeric, 0) < 180 then 'bullet' when split_part(s, '+', 1)::numeric + 40 * coalesce(nullif(split_part(s, '+', 2), '')::numeric, 0) < 600 then 'blitz' else 'rapid' end
  from (select substring(p_pgn from '\[TimeControl "([0-9]{1,6}(?:[+/][0-9]{1,6})?)"') as s) x $$;
create or replace function public._lc206_result(p_who text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare j timestamptz; x record; b int; l int; t0 timestamptz; t1 timestamptz; best jsonb; n int;
begin
  if coalesce(p_who, '') = '' then return null; end if;
  select min(created_at) into j from public.lc147_games where coalesce(uid::text, token, device) = p_who; if j is null then return null; end if;
  if p_who ~ '^[0-9a-f-]{36}$' then select least(j, created_at) into j from auth.users where id = p_who::uuid; select least(j, min(opened_at)) into j from public.lc126_invites where claimed_uid = p_who::uuid;
  else select least(j, min(opened_at)) into j from public.lc126_invites where token = p_who; end if;
  for x in select site, public._lc206_class(pgn) as cl, count(*) as n from public.lc147_games where coalesce(uid::text, token, device) = p_who and rating between 100 and 3300 and played_at is not null group by 1, 2 having count(*) >= 5 order by 3 desc loop
    if x.cl in ('', 'daily') then continue; end if;
    /* the rating of that first day: the three games just before it, else the first three after it */
    select percentile_disc(0.5) within group (order by rating), max(played_at), count(*) into b, t0, n from (select rating, played_at from public.lc147_games where coalesce(uid::text, token, device) = p_who and site = x.site and public._lc206_class(pgn) = x.cl and rating is not null and played_at <= j + interval '1 day' and played_at > j - interval '60 days' order by played_at desc limit 3) q;
    if n < 2 then select percentile_disc(0.5) within group (order by rating), min(played_at), count(*) into b, t0, n from (select rating, played_at from public.lc147_games where coalesce(uid::text, token, device) = p_who and site = x.site and public._lc206_class(pgn) = x.cl and rating is not null and played_at > j order by played_at limit 3) q; end if;
    if n < 2 then continue; end if;
    select percentile_disc(0.5) within group (order by rating), max(played_at), count(*) into l, t1, n from (select rating, played_at from public.lc147_games where coalesce(uid::text, token, device) = p_who and site = x.site and public._lc206_class(pgn) = x.cl and rating is not null and played_at > greatest(t0, j) order by played_at desc limit 3) q;
    if n < 3 or t1 < greatest(t0, j) + interval '7 days' or l - b < 10 then continue; end if;
    if best is null or l - b > (best ->> 'gain')::int then best := jsonb_build_object('from', b, 'to', l, 'gain', l - b, 'days', greatest(7, round(extract(epoch from t1 - greatest(t0, j)) / 86400)::int), 'cls', x.cl, 'site', x.site); end if;
  end loop;
  return best;
end $$;

create or replace function public.lc147_pick(p_kind text, p_buyers_first boolean, p_exclude_used boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare r record; nm text;
begin
  perform public._lc_require_admin();
  /* once per person: what the rating did since their first day here */
  with pr as materialized (select q.who, public._lc206_result(q.who) as res from (select distinct coalesce(uid::text, token, device) as who from public.lc147_games) q)
  select * into r from (
    select m.*, g.pgn, g.color, g.rating, g.opening, g.site, g.result, g.played_at,
      public._lc147_buyer(public._lc147_email(g.uid, g.token)) as buyer, pr.res
    from public.lc147_moments m join public.lc147_games g on g.id = m.game_id left join pr on pr.who = coalesce(g.uid::text, g.token, g.device)
    where m.kind = case when p_kind = 'good' then 'good' else 'bad' end and not m.hidden
      and (not coalesce(p_exclude_used, true) or m.used_at is null)
      and not exists (select 1 from public.lc147_moments d where d.fen = m.fen and d.san = m.san and d.kind = m.kind and d.id <> m.id
        and (d.hidden or (coalesce(p_exclude_used, true) and d.used_at is not null) or d.id > m.id))
    order by (coalesce(m.cls, '') <> '') desc, m.created_at desc limit 600) x
  -- 9.141.0: a student with a result first, the biggest one on top; then a good move that Stockfish confirmed already, the buyers, the rest
  order by coalesce((x.res ->> 'gain')::int, 0) desc,
    case when x.kind = 'good' and coalesce(x.cls, '') <> '' then 0 else 1 end,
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
    'res', r.res, 'site', r.site, 'result', r.result, 'played_at', r.played_at, 'buyer', r.buyer,
    'counts', public._lc202_waiting());
end $$;
create or replace function public.lc149_student_game(p_buyers_first boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare r record;
begin
  perform public._lc_require_admin();
  with pr as materialized (select q.who, public._lc206_result(q.who) as res from (select distinct coalesce(uid::text, token, device) as who from public.lc147_games where reviewed_at is null) q)
  select * into r from (
    select g.*, public._lc147_buyer(public._lc147_email(g.uid, g.token)) as buyer, pr.res,
      (select count(*) from public.lc147_moments m where m.game_id = g.id and not m.hidden) as nm,
      (select coalesce(max(loss), 0) from public.lc147_moments m where m.game_id = g.id and m.kind = 'bad') as worst
    from public.lc147_games g left join pr on pr.who = coalesce(g.uid::text, g.token, g.device) where g.reviewed_at is null
    order by g.created_at desc limit 400) x
  where x.nm > 0
  order by coalesce((x.res ->> 'gain')::int, 0) desc, case when coalesce(p_buyers_first, true) and x.buyer is not null then 0 else 1 end, x.worst desc, x.played_at desc nulls last
  limit 1;
  if r.id is null then return jsonb_build_object('ok', true, 'empty', true, 'waiting', 0); end if;
  return jsonb_build_object('ok', true, 'id', r.id, 'pgn', r.pgn, 'color', r.color, 'rating', r.rating, 'opening', r.opening, 'result', r.result, 'res', r.res,
    'site', r.site, 'played_at', r.played_at, 'buyer', r.buyer, 'name', public._lc149_name(r.id),
    'key_plies', coalesce((select jsonb_agg(m.ply order by m.ply) from public.lc147_moments m where m.game_id = r.id and not m.hidden), '[]'::jsonb),
    'waiting', (select count(*) from public.lc147_games where reviewed_at is null));
end $$;

do $$ declare f text; begin
  foreach f in array array['public._lc206_class(text)', 'public._lc206_result(text)'] loop execute 'revoke all on function ' || f || ' from public, anon, authenticated'; end loop;
  foreach f in array array['public.lc147_pick(text, boolean, boolean)', 'public.lc149_student_game(boolean)'] loop execute 'revoke all on function ' || f || ' from public, anon'; execute 'grant execute on function ' || f || ' to authenticated'; end loop;
end $$;
