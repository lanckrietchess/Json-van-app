-- LC200 (9.138.0, asked by Kyenzo on 26 Dec 2026): the Elo race goes on in seasons.
--   Season 1 runs until 1 February 2027 and keeps its prize (3 extra months of Pro). Then 2 months (until 1 April), then every 3 months, so one season always
--   ends on 1 January. The prize of every next season is one month of Pro.
--   lc200_roll (every hour) closes a season that is over: who raced goes into lc200_race, the start of everybody is empty again, and the next season opens. Nobody is
--   entered by themselves: who raced before joins again with one tap. While the race is switched off, nothing rolls.
--   And one repair: the language of a member (LC117) was only kept for English and Turkish; now for every language of the app.
--   And two old numbers in texts nobody sees unless a setting is empty: 304 (not 355) and 630 Elo in 2 months (not 6 weeks).
-- Run after LC191 (lc155_state of that file is the one that is widened here). Nothing here removes anything. Test: python3 tests/lc200_sql.test.py

create table if not exists public.lc200_race (id bigint generated always as identity primary key, season int not null, starts_at timestamptz, ends_at timestamptz not null, months int not null default 1, email text not null, user_id uuid,
  site text not null, uname text not null, race_at timestamptz not null, won_at timestamptz, closed_at timestamptz not null default now());
create unique index if not exists lc200_race_one on public.lc200_race (season, email);
create index if not exists lc200_race_mail on public.lc200_race (email, season desc);
alter table public.lc200_race enable row level security;
revoke all on table public.lc200_race from public, anon, authenticated;
insert into public.lc164_list (tbl, col, k, acct) values ('lc200_race', 'email', 'e', '') on conflict do nothing;   -- somebody who takes his account away takes this along

-- the end of the season that starts on p_start, on the clock of Brussels: February has two months, every other season three
create or replace function public._lc200_next(p_start timestamptz) returns timestamptz language sql immutable set search_path = public as $$
  select (l + case when extract(month from l) = 2 then interval '2 months' else interval '3 months' end) at time zone 'Europe/Brussels' from (select p_start at time zone 'Europe/Brussels' as l) x $$;

create or replace function public.lc200_roll() returns jsonb language plpgsql security definer set search_path = public as $$
declare c jsonb := public._lc155_get('offer'); s timestamptz; e timestamptz; n int := 0; sn int := coalesce((public._lc155_get('offer')->>'gw_season')::int, 1);
begin
  e := (c->>'gw_ends')::timestamptz;
  if coalesce((c->>'gw_on')::boolean, false) is not true or coalesce((c->>'gw_seasons')::boolean, true) is not true or e is null or now() < e then return jsonb_build_object('ok', true, 'rolled', false); end if;
  insert into public.lc200_race (season, starts_at, ends_at, months, email, user_id, site, uname, race_at)
    select sn, (c->>'gw_from')::timestamptz, e, coalesce((c->>'gw_months')::int, 3), g.email, g.user_id, g.site, g.uname, g.race_at from public.lc155_giveaway g where g.race_at is not null and g.site is not null and g.uname is not null
    on conflict (season, email) do nothing;
  get diagnostics n = row_count;
  update public.lc155_giveaway set race_at = null where race_at is not null;
  s := e; e := public._lc200_next(s); while e <= now() loop s := e; e := public._lc200_next(s); end loop;
  update public.lc155_cfg set v = v || jsonb_build_object('gw_from', s, 'gw_ends', e, 'gw_season', sn + 1, 'gw_months', 1), updated_at = now() where k = 'offer';
  return jsonb_build_object('ok', true, 'rolled', true, 'season', sn + 1, 'closed', n, 'ends_at', e);
end $$;

-- the page: which season it is, since when, the prize, and the season this person raced in before (one tap to join again)
create or replace function public.lc155_state() returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := lower(coalesce(public._lc26_email(), '')); c jsonb := public._lc155_get('offer'); g public.lc155_giveaway; r public.lc200_race; a jsonb := public._lc155_after(e);
begin
  if e <> '' then select * into g from public.lc155_giveaway where email = e; select * into r from public.lc200_race where email = e order by season desc limit 1; end if;
  return jsonb_build_object('ok', true, 'now', now(), 'signed_in', e <> '', 'offer', public._lc155_offer(e), 'counts', public._lc155_counts(), 'extra', coalesce(c->'extra', '[]'::jsonb),
    'paused', case when e = '' then null else public._lc191_paused(e) end, 'friend', e <> '' and exists (select 1 from public.lc73_attrib where lower(email) = e and coalesce(ref, '') <> '') and not exists (select 1 from public.lc191_gives where friend = e),
    'after', case when a is null then null else a - 'sub' end, 'founding_left', public._lc155_founding_left(),
    'gw', jsonb_build_object('on', coalesce((c->>'gw_on')::boolean, false) and now() < (c->>'gw_ends')::timestamptz, 'ends_at', c->>'gw_ends', 'mail', g.mail_at is not null, 'promo', coalesce(g.promo, ''), 'promo_url', coalesce(g.promo_url, ''),
      'mail_on', coalesce((c->>'gw_mail')::boolean, false), 'race', case when g.race_at is null then null else jsonb_build_object('site', g.site, 'name', g.uname, 'at', g.race_at) end,
      'season', coalesce((c->>'gw_season')::int, 1), 'from', c->>'gw_from', 'months', coalesce((c->>'gw_months')::int, 3), 'goes_on', coalesce((c->>'gw_seasons')::boolean, true),
      'last', case when r.id is null then null else jsonb_build_object('season', r.season, 'site', r.site, 'name', r.uname, 'at', r.race_at, 'ends_at', r.ends_at, 'months', r.months, 'won', r.won_at is not null) end));
end $$;

-- the owner: the season that closed last, with everybody who raced (his page recomputes every gain from the public games), and who won it
create or replace function public.lc200_seasons() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._lc151_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_object('ok', true, 'seasons', coalesce((select jsonb_agg(jsonb_build_object('season', x.season, 'starts_at', x.s, 'ends_at', x.e, 'months', x.m,
      'entries', (select jsonb_agg(jsonb_build_object('email', r.email, 'site', r.site, 'name', r.uname, 'race_at', r.race_at, 'won', r.won_at is not null, 'team', public._lc139_admin_email(r.email)) order by r.race_at) from public.lc200_race r where r.season = x.season)) order by x.season desc)
    from (select season, min(starts_at) s, max(ends_at) e, max(months) m from public.lc200_race group by season order by season desc limit 2) x), '[]'::jsonb));
end $$;
create or replace function public.lc200_won(p_season int, p_email text) returns jsonb language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public._lc151_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.lc200_race set won_at = case when email = lower(btrim(coalesce(p_email, ''))) then coalesce(won_at, now()) else null end where season = p_season;
  select count(*) into n from public.lc200_race where season = p_season and won_at is not null;
  return jsonb_build_object('ok', n = 1);
end $$;

-- the language a member picked, on every device of his: the old column only takes English and Turkish, so the real choice stands beside it
alter table public.lc117_prefs add column if not exists code text check (code ~ '^[a-z]{2,3}$');
create or replace function public.lc117_lang_set(p_lang text) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  if coalesce(p_lang, '') !~ '^[a-z]{2,3}$' then return jsonb_build_object('ok', false, 'error', 'lang'); end if;
  insert into public.lc117_prefs (user_id, lang, code, updated_at) values (uid, case when p_lang = 'tr' then 'tr' else 'en' end, p_lang, now())
    on conflict (user_id) do update set lang = excluded.lang, code = excluded.code, updated_at = now();
  return jsonb_build_object('ok', true, 'lang', p_lang);
end $$;
create or replace function public.lc117_lang_get() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); r record;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  select coalesce(code, lang) as l, updated_at into r from public.lc117_prefs where user_id = uid;
  if not found then return jsonb_build_object('ok', true, 'lang', null); end if;
  return jsonb_build_object('ok', true, 'lang', r.l, 'at', r.updated_at);
end $$;

do $x$
declare r record; f text;
begin
  for r in select * from (values ('public._lc135_cfg()', 'from 355 to 2105 in 2 years and 10 months', 'from 304 to 2105 in less than 3 years'), ('public._lc141_cfg()', '630 Elo in 6 weeks', '630 Elo in 2 months')) v(fn, a, b) loop
    if to_regprocedure(r.fn) is null then continue; end if;
    f := pg_get_functiondef(to_regprocedure(r.fn)); if position(r.a in f) > 0 then execute replace(f, r.a, r.b); end if;
  end loop;
end $x$;

revoke all on function public._lc200_next(timestamptz), public.lc200_roll(), public.lc155_state(), public.lc200_seasons(), public.lc200_won(int, text), public.lc117_lang_set(text), public.lc117_lang_get() from public, anon, authenticated;
grant execute on function public.lc155_state() to anon, authenticated;
grant execute on function public.lc200_seasons(), public.lc200_won(int, text), public.lc117_lang_set(text), public.lc117_lang_get() to authenticated;
do $x$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('lc200-race', '4 * * * *', 'select public.lc200_roll();'); end if;
exception when others then raise notice 'the hourly clock was not set: %', sqlerrm; end $x$;
