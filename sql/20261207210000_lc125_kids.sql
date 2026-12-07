-- LC125 (9.93.0): the Kids product for parents (separate funnel: /kids, kids_mode in the app).
--  kids_subs      one row per Kids checkout (the stripe function writes it; the licence is tier 1 with flags.kids)
--  kids_progress  one row per signed-in account that uses kids mode: the child's name, the parent's e-mail and opt-in, progress
--                 (rules / basics done, puzzles, bot games), minutes per day, the weekly mail and the 500 Elo milestone with its code
--  kids_mail_log  every parent mail the kids-mail function sent or skipped
-- RLS on, no grants: the app calls kids_state / kids_save / kids_parent_set (auth.uid()); the function uses the service role.

create table if not exists public.kids_subs (
  session_id text primary key,
  email text not null default '',
  plan text not null check (plan in ('month', 'year')),
  amount_cents int not null default 0,
  status text not null default 'open' check (status in ('open', 'paid', 'expired', 'canceled', 'refunded')),
  subscription_id text, customer_id text, license_key text,
  consent_v text,
  created_at timestamptz not null default now(), paid_at timestamptz, ended_at timestamptz
);
create index if not exists kids_subs_email on public.kids_subs (lower(email));
create index if not exists kids_subs_sub on public.kids_subs (subscription_id);
alter table public.kids_subs enable row level security;
revoke all on public.kids_subs from public, anon, authenticated;

create table if not exists public.kids_progress (
  user_id uuid primary key,
  email text not null default '',
  kid_name text not null default '',
  parent_email text not null default '',
  parent_opt boolean not null default true,
  data jsonb not null default '{}'::jsonb,
  minutes jsonb not null default '{}'::jsonb,
  week_base jsonb not null default '{}'::jsonb,
  weekly_sent_at timestamptz,
  milestone_at timestamptz, milestone_code text, milestone_mailed_at timestamptz, milestone_used_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.kids_progress enable row level security;
revoke all on public.kids_progress from public, anon, authenticated;

create table if not exists public.kids_mail_log (
  id bigserial primary key, user_id uuid, kind text not null, to_email text not null default '', status text not null, error text, at timestamptz not null default now()
);
alter table public.kids_mail_log enable row level security;
revoke all on public.kids_mail_log from public, anon, authenticated;

-- the milestone rule (pure): every rule and basic done and at least `wins` wins in the last `of` games against the 500 bot
create or replace function public._kids_milestone_ok(p_data jsonb, p_rules int default 12, p_basics int default 6, p_wins int default 3, p_of int default 5) returns boolean language sql immutable as $$
  select coalesce((select count(*) from jsonb_array_elements_text(coalesce(p_data->'done', '[]'::jsonb)) x where x like 'r-%'), 0) >= p_rules
     and coalesce((select count(*) from jsonb_array_elements_text(coalesce(p_data->'done', '[]'::jsonb)) x where x like 'b-%'), 0) >= p_basics
     and coalesce((select count(*) from (select g from jsonb_array_elements(coalesce(p_data->'bot'->'games', '[]'::jsonb)) with ordinality t(g, i)
           where (g->>'lv')::int >= 500 order by i desc limit p_of) z where z.g->>'res' = 'win'), 0) >= p_wins
$$;

create or replace function public._kids_email() returns text language plpgsql stable security definer set search_path = public as $$
declare e text;
begin
  begin execute 'select lower(email) from auth.users where id = auth.uid()' into e; exception when others then e := null; end;
  if e is null then e := lower(coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'email', '')); end if;
  return coalesce(e, '');
end $$;

-- is this e-mail a Kids subscriber (an active tier-1 licence with flags.kids)?
create or replace function public._kids_licensed(p_email text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  begin execute 'select jsonb_build_object(''plan'', flags->>''plan'', ''until'', expires_at) from public.licenses where lower(email) = lower($1) and coalesce(revoked, false) = false
      and coalesce((flags->>''kids'')::boolean, false) and (expires_at is null or expires_at > now()) order by expires_at desc nulls first limit 1' into r using p_email;
  exception when undefined_table or undefined_column then r := null; end;
  return r;
end $$;

create or replace function public.kids_state() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare u uuid := auth.uid(); e text; p record; lic jsonb;
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  e := public._kids_email(); lic := public._kids_licensed(e);
  select * into p from public.kids_progress where user_id = u;
  return jsonb_build_object('ok', true, 'email', e, 'licensed', lic is not null, 'licence', lic,
    'progress', case when p.user_id is null then null else jsonb_build_object('kid_name', p.kid_name, 'parent_email', p.parent_email, 'parent_opt', p.parent_opt, 'data', p.data,
      'milestone_at', p.milestone_at, 'milestone_code', case when p.milestone_used_at is null then p.milestone_code end, 'weekly_sent_at', p.weekly_sent_at) end);
end $$;

-- the app saves the progress (merged and clamped here) and the minutes of today; the milestone is decided here, once
create or replace function public.kids_save(p_data jsonb, p_minutes int default 0) returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); e text; d jsonb; done jsonb; games jsonb; m jsonb; today text := to_char((now() at time zone 'Europe/Brussels')::date, 'YYYY-MM-DD'); p record; ms boolean := false; code text;
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  e := public._kids_email();
  insert into public.kids_progress (user_id, email, parent_email) values (u, e, e) on conflict (user_id) do nothing;
  select * into p from public.kids_progress where user_id = u for update;
  -- done: union of ids (r-*, b-*), at most 60
  select coalesce(jsonb_agg(distinct x), '[]'::jsonb) into done from (
    select jsonb_array_elements_text(coalesce(p.data->'done', '[]'::jsonb)) x
    union select left(jsonb_array_elements_text(coalesce(p_data->'done', '[]'::jsonb)), 20)) z where x ~ '^[rb]-[a-z0-9-]{1,18}$';
  -- bot games: the client's last 30 (level 100..500, res win / draw / loss)
  select coalesce(jsonb_agg(g order by i), '[]'::jsonb) into games from (
    select jsonb_build_object('lv', least(500, greatest(100, round(coalesce((x->>'lv')::numeric, 100) / 100) * 100)), 'res', case when x->>'res' in ('win', 'draw', 'loss') then x->>'res' else 'loss' end, 'at', left(coalesce(x->>'at', ''), 30)) g, i
    from jsonb_array_elements(coalesce(p_data->'bot'->'games', p.data->'bot'->'games', '[]'::jsonb)) with ordinality t(x, i) order by i desc limit 30) z;
  d := jsonb_build_object('done', done,
    'puzzles', greatest(coalesce((p.data->>'puzzles')::int, 0), least(100000, coalesce((p_data->>'puzzles')::int, 0))),
    'puzzle_ids', coalesce((select jsonb_agg(distinct x) from (select jsonb_array_elements_text(coalesce(p.data->'puzzle_ids', '[]'::jsonb)) x union select left(jsonb_array_elements_text(coalesce(p_data->'puzzle_ids', '[]'::jsonb)), 12)) z where x ~ '^k[mf]-[0-9]{3}$'), '[]'::jsonb),
    'bot', jsonb_build_object('level', least(500, greatest(100, coalesce((p_data->'bot'->>'level')::int, (p.data->'bot'->>'level')::int, 100))), 'games', games,
      'total', greatest(coalesce((p.data->'bot'->>'total')::int, 0), least(100000, coalesce((p_data->'bot'->>'total')::int, 0)), jsonb_array_length(games))),
    'rating', least(3000, greatest(0, coalesce((p_data->>'rating')::int, (p.data->>'rating')::int, 0))));
  m := p.minutes || jsonb_build_object(today, least(1440, coalesce((p.minutes->>today)::int, 0) + greatest(0, least(30, coalesce(p_minutes, 0)))));
  -- keep 120 days of minutes
  m := (select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from jsonb_each(m) t(k, v) where k >= to_char((now() - interval '120 days')::date, 'YYYY-MM-DD'));
  if p.milestone_at is null and public._kids_milestone_ok(d) then
    ms := true; code := 'KIDS500-' || upper(substr(md5(u::text || clock_timestamp()::text), 1, 6));
  end if;
  update public.kids_progress set data = d, minutes = m, email = case when email = '' then e else email end, updated_at = now(),
    milestone_at = case when ms then now() else milestone_at end, milestone_code = case when ms then code else milestone_code end
  where user_id = u;
  return jsonb_build_object('ok', true, 'milestone', ms, 'code', case when ms then code end, 'data', d);
end $$;

create or replace function public.kids_parent_set(p_parent_email text, p_kid_name text, p_opt boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); pe text := lower(trim(coalesce(p_parent_email, '')));
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  if pe <> '' and pe !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return jsonb_build_object('ok', false, 'error', 'email'); end if;
  insert into public.kids_progress (user_id, email, parent_email) values (u, public._kids_email(), coalesce(nullif(pe, ''), public._kids_email())) on conflict (user_id) do nothing;
  update public.kids_progress set parent_email = coalesce(nullif(pe, ''), parent_email), kid_name = left(regexp_replace(coalesce(p_kid_name, ''), '[<>]', '', 'g'), 40), parent_opt = coalesce(p_opt, true), updated_at = now() where user_id = u;
  return jsonb_build_object('ok', true);
end $$;

-- the Pro discount of the milestone: 20 % once, within 60 days of the milestone (the stripe function asks; service role only)
create or replace function public._kids_reward_pct(p_email text) returns int language sql stable security definer set search_path = public as $$
  select case when exists (select 1 from public.kids_progress where (lower(parent_email) = lower(p_email) or lower(email) = lower(p_email)) and milestone_at is not null and milestone_used_at is null and milestone_at > now() - interval '60 days') then 20 else 0 end
$$;
create or replace function public._kids_reward_used(p_email text, p_session text) returns void language sql security definer set search_path = public as $$
  update public.kids_progress set milestone_used_at = now() where (lower(parent_email) = lower(p_email) or lower(email) = lower(p_email)) and milestone_at is not null and milestone_used_at is null
$$;

-- the weekly report numbers for one child (the function builds the mail from this)
create or replace function public._kids_week(p_user uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare p record; mins int := 0; days int := 0; k text; v jsonb; base jsonb; done_new int; pz_new int; wins int; games int; lv int;
begin
  select * into p from public.kids_progress where user_id = p_user; if not found then return null; end if;
  for k, v in select * from jsonb_each(p.minutes) loop
    if k >= to_char((now() at time zone 'Europe/Brussels')::date - 6, 'YYYY-MM-DD') then mins := mins + coalesce(v::text::int, 0); if coalesce(v::text::int, 0) > 0 then days := days + 1; end if; end if;
  end loop;
  base := coalesce(p.week_base, '{}'::jsonb);
  done_new := jsonb_array_length(coalesce(p.data->'done', '[]'::jsonb)) - coalesce((base->>'done')::int, 0);
  pz_new := coalesce((p.data->>'puzzles')::int, 0) - coalesce((base->>'puzzles')::int, 0);
  games := coalesce((p.data->'bot'->>'total')::int, jsonb_array_length(coalesce(p.data->'bot'->'games', '[]'::jsonb))) - coalesce((base->>'games')::int, 0);
  select count(*) into wins from (select g from jsonb_array_elements(coalesce(p.data->'bot'->'games', '[]'::jsonb)) with ordinality t(g, i) order by i desc limit least(30, greatest(0, games))) z where z.g->>'res' = 'win';
  lv := coalesce((p.data->'bot'->>'level')::int, 100);
  return jsonb_build_object('kid', p.kid_name, 'to', p.parent_email, 'opt', p.parent_opt, 'minutes', mins, 'days', days, 'done_total', jsonb_array_length(coalesce(p.data->'done', '[]'::jsonb)),
    'done_new', greatest(0, done_new), 'done', p.data->'done', 'puzzles_new', greatest(0, pz_new), 'puzzles', coalesce((p.data->>'puzzles')::int, 0), 'games', greatest(0, games), 'wins', wins, 'bot_level', lv,
    'milestone_at', p.milestone_at, 'milestone_code', p.milestone_code);
end $$;
-- after a weekly mail: the base for next week's "new this week"
create or replace function public._kids_week_done(p_user uuid, p_status text, p_error text) returns void language plpgsql security definer set search_path = public as $$
begin
  update public.kids_progress set weekly_sent_at = now(), week_base = jsonb_build_object('done', jsonb_array_length(coalesce(data->'done', '[]'::jsonb)), 'puzzles', coalesce((data->>'puzzles')::int, 0), 'games', coalesce((data->'bot'->>'total')::int, jsonb_array_length(coalesce(data->'bot'->'games', '[]'::jsonb))))
  where user_id = p_user;
  insert into public.kids_mail_log (user_id, kind, to_email, status, error) select p_user, 'weekly', parent_email, p_status, p_error from public.kids_progress where user_id = p_user;
end $$;

-- owner: every child, the subscriptions and the mail log
create or replace function public.kids_admin() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare adm boolean := false;
begin
  begin execute 'select public.is_admin()' into adm; exception when undefined_function then adm := false; end;
  if not coalesce(adm, false) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true,
    'kids', coalesce((select jsonb_agg(jsonb_build_object('email', email, 'kid', kid_name, 'parent', parent_email, 'opt', parent_opt, 'done', jsonb_array_length(coalesce(data->'done', '[]'::jsonb)), 'puzzles', coalesce((data->>'puzzles')::int, 0),
        'bot', coalesce((data->'bot'->>'level')::int, 100), 'games', jsonb_array_length(coalesce(data->'bot'->'games', '[]'::jsonb)), 'week', public._kids_week(user_id)->'minutes', 'weekly_sent_at', weekly_sent_at,
        'milestone_at', milestone_at, 'milestone_used_at', milestone_used_at, 'updated_at', updated_at, 'licensed', public._kids_licensed(email) is not null) order by updated_at desc) from public.kids_progress), '[]'::jsonb),
    'subs', coalesce((select jsonb_agg(jsonb_build_object('email', email, 'plan', plan, 'status', status, 'cents', amount_cents, 'created_at', created_at, 'paid_at', paid_at) order by created_at desc) from (select * from public.kids_subs order by created_at desc limit 200) s), '[]'::jsonb),
    'mails', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'to', to_email, 'status', status, 'error', error, 'at', at) order by at desc) from (select * from public.kids_mail_log order by at desc limit 100) m), '[]'::jsonb));
end $$;

do $g$
declare f text;
begin
  foreach f in array array['public._kids_milestone_ok(jsonb, int, int, int, int)', 'public._kids_email()', 'public._kids_licensed(text)', 'public._kids_reward_pct(text)', 'public._kids_reward_used(text, text)',
      'public._kids_week(uuid)', 'public._kids_week_done(uuid, text, text)'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['public.kids_state()', 'public.kids_save(jsonb, int)', 'public.kids_parent_set(text, text, boolean)', 'public.kids_admin()'] loop
    execute 'revoke all on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
end $g$;

-- the weekly mail: the kids-mail function every Sunday 17:07 Brussels (16:07 UTC in winter), with the vault secret kids_cron_key
do $c$
begin
  if not exists (select 1 from vault.secrets where name = 'kids_cron_key') then perform vault.create_secret(encode(gen_random_bytes(24), 'hex'), 'kids_cron_key'); end if;
exception when others then raise notice 'vault: %', sqlerrm;
end $c$;
do $c$
begin
  perform cron.unschedule('lc125-kids-mail') where exists (select 1 from cron.job where jobname = 'lc125-kids-mail');
  perform cron.schedule('lc125-kids-mail', '7 16 * * 0', $j$select net.http_post(url := 'https://wllljllajadiwjdsageu.supabase.co/functions/v1/kids-mail/cron', headers := jsonb_build_object('Content-Type', 'application/json', 'x-kids-key', (select decrypted_secret from vault.decrypted_secrets where name = 'kids_cron_key')), body := '{}'::jsonb, timeout_milliseconds := 60000)$j$);
  -- the milestone mail goes out within the hour
  perform cron.unschedule('lc125-kids-milestone') where exists (select 1 from cron.job where jobname = 'lc125-kids-milestone');
  perform cron.schedule('lc125-kids-milestone', '23 * * * *', $j$select net.http_post(url := 'https://wllljllajadiwjdsageu.supabase.co/functions/v1/kids-mail/milestones', headers := jsonb_build_object('Content-Type', 'application/json', 'x-kids-key', (select decrypted_secret from vault.decrypted_secrets where name = 'kids_cron_key')), body := '{}'::jsonb, timeout_milliseconds := 60000)$j$);
exception when others then raise notice 'cron: %', sqlerrm;
end $c$;
