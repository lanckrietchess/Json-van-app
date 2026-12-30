-- 9.139.0: Mathijs went from 525 (14 September 2024) to 1175 (10 November 2024) in 403 rated rapid games on Chess.com: 650 points in two months, not 630
-- (Kyenzo said so on 30 December 2026, and his public games say the same). The two default texts that still had the old number, and the text he saved himself.
-- Additive, safe to run more than once. Test: python3 tests/lc203_sql.test.py
do $x$
declare r record; f text;
begin
  for r in select * from (values ('public._lc141_cfg()', 'gained 630 Elo', 'gained 650 Elo'), ('public._lc187_follow_cfg()', 'gained more than 630 Elo', 'gained 650 Elo')) v(fn, a, b) loop
    if to_regprocedure(r.fn) is null then continue; end if;
    f := pg_get_functiondef(to_regprocedure(r.fn)); if position(r.a in f) > 0 then execute replace(f, r.a, r.b); end if;
  end loop;
end $x$;
update public.lc129_cfg set settings = replace(settings::text, 'gained 630 Elo', 'gained 650 Elo')::jsonb where settings::text like '%gained 630 Elo%';
