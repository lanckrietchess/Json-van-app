-- 9.95.0 (LC130, on top of LC125 Kids mode, sql/20261207210000_lc125_kids.sql):
--  1. Reward time: a finished lesson or a solved puzzle earns minutes for the apps the parent picked (default 15 per lesson, 3 per
--     puzzle, at most 60 a day). A web app cannot open, block or unlock another app (not on Android, not on iPhone): the parent blocks
--     the apps with Google Family Link or Apple Screen Time and gives the earned minutes there as bonus time, then taps "Given" here.
--     Every minute earned and given is logged (kids_progress.rew, per day; kids_rew_log, one row per grant).
--  2. Progress per day (kids_progress.snaps: lessons, puzzles, bot games at the end of each day, 70 days), so a report can say what is
--     new in the last day, 7 days or 30 days.
--  3. Reports by e-mail: daily, weekly and monthly, each on / off for the parent (kids_progress.report), in the parent's language
--     (en / nl / fr / de, kids_progress.lang). kids-mail /cron {kind}: pg_cron daily 17:37 UTC, weekly Sunday 16:07 UTC, monthly the 1st.
alter table public.kids_progress add column if not exists report jsonb not null default '{"daily": false, "weekly": true, "monthly": true}'::jsonb;
alter table public.kids_progress add column if not exists rew jsonb not null default '{}'::jsonb;
alter table public.kids_progress add column if not exists snaps jsonb not null default '{}'::jsonb;
alter table public.kids_progress add column if not exists lang text not null default 'en';
alter table public.kids_progress add column if not exists daily_sent_at timestamptz;
alter table public.kids_progress add column if not exists monthly_sent_at timestamptz;

create table if not exists public.kids_rew_log (
  id bigserial primary key, user_id uuid not null, mins int not null check (mins between 1 and 240), app text not null default '', how text not null default '',
  at timestamptz not null default now());
create index if not exists kids_rew_log_user on public.kids_rew_log (user_id, at desc);
alter table public.kids_rew_log enable row level security;
revoke all on public.kids_rew_log from public, anon, authenticated;

-- the reward rule (pure): what the device says it earned per day, never more than the parent's daily cap, never less than the server knew
create or replace function public._kids_rew_merge(p_old jsonb, p_new jsonb) returns jsonb language plpgsql immutable as $$
declare cap int; per_l int; per_p int; apps jsonb; earned jsonb := '{}'::jsonb; k text; v jsonb; cut text := to_char((now() - interval '70 days')::date, 'YYYY-MM-DD');
begin
  p_old := coalesce(p_old, '{}'::jsonb); p_new := coalesce(p_new, '{}'::jsonb);
  cap := least(240, greatest(0, coalesce((p_new->>'cap')::int, (p_old->>'cap')::int, 60)));
  per_l := least(60, greatest(0, coalesce((p_new->>'per_lesson')::int, (p_old->>'per_lesson')::int, 15)));
  per_p := least(30, greatest(0, coalesce((p_new->>'per_puzzle')::int, (p_old->>'per_puzzle')::int, 3)));
  apps := coalesce((select jsonb_agg(left(regexp_replace(x, '[<>]', '', 'g'), 24)) from (select jsonb_array_elements_text(coalesce(p_new->'apps', p_old->'apps', '[]'::jsonb)) x limit 12) z where btrim(x) <> ''), '[]'::jsonb);
  for k, v in select * from jsonb_each(coalesce(p_old->'earned', '{}'::jsonb)) loop
    if k ~ '^\d{4}-\d{2}-\d{2}$' and k >= cut then earned := earned || jsonb_build_object(k, least(cap, greatest(0, coalesce(v::text::int, 0)))); end if;
  end loop;
  for k, v in select * from jsonb_each(coalesce(p_new->'earned', '{}'::jsonb)) loop
    if k ~ '^\d{4}-\d{2}-\d{2}$' and k >= cut then earned := earned || jsonb_build_object(k, least(cap, greatest(coalesce((earned->>k)::int, 0), coalesce(v::text::int, 0)))); end if;
  end loop;
  return jsonb_build_object('cap', cap, 'per_lesson', per_l, 'per_puzzle', per_p, 'apps', apps, 'earned', earned,
    'on', coalesce((p_new->>'on')::boolean, (p_old->>'on')::boolean, true));
end $$;

-- kids_save (LC125) + the reward minutes + today's snapshot
create or replace function public.kids_save(p_data jsonb, p_minutes int default 0) returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); e text; d jsonb; done jsonb; games jsonb; m jsonb; today text := to_char((now() at time zone 'Europe/Brussels')::date, 'YYYY-MM-DD'); p record; ms boolean := false; code text; sn jsonb;
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  e := public._kids_email();
  insert into public.kids_progress (user_id, email, parent_email) values (u, e, e) on conflict (user_id) do nothing;
  select * into p from public.kids_progress where user_id = u for update;
  select coalesce(jsonb_agg(distinct x), '[]'::jsonb) into done from (
    select jsonb_array_elements_text(coalesce(p.data->'done', '[]'::jsonb)) x
    union select left(jsonb_array_elements_text(coalesce(p_data->'done', '[]'::jsonb)), 20)) z where x ~ '^[rb]-[a-z0-9-]{1,18}$';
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
  m := (select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from jsonb_each(m) t(k, v) where k >= to_char((now() - interval '120 days')::date, 'YYYY-MM-DD'));
  sn := coalesce(p.snaps, '{}'::jsonb) || jsonb_build_object(today, jsonb_build_object('done', jsonb_array_length(done), 'puzzles', (d->>'puzzles')::int, 'games', (d->'bot'->>'total')::int, 'level', (d->'bot'->>'level')::int));
  sn := (select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from jsonb_each(sn) t(k, v) where k >= to_char((now() - interval '70 days')::date, 'YYYY-MM-DD'));
  if p.milestone_at is null and public._kids_milestone_ok(d) then
    ms := true; code := 'KIDS500-' || upper(substr(md5(u::text || clock_timestamp()::text), 1, 6));
  end if;
  update public.kids_progress set data = d, minutes = m, snaps = sn, email = case when email = '' then e else email end, updated_at = now(),
    rew = case when p_data ? 'rew' then public._kids_rew_merge(rew, p_data->'rew') else rew end,
    lang = case when coalesce(p_data->>'lang', '') ~ '^[a-z]{2}(-[A-Z]{2})?$' then left(p_data->>'lang', 5) else lang end,
    milestone_at = case when ms then now() else milestone_at end, milestone_code = case when ms then code else milestone_code end
  where user_id = u;
  return jsonb_build_object('ok', true, 'milestone', ms, 'code', case when ms then code end, 'data', d,
    'rew', (select rew from public.kids_progress where user_id = u), 'given', (select coalesce(sum(mins), 0) from public.kids_rew_log where user_id = u and at > now() - interval '70 days'));
end $$;

-- the parent's settings: reward rules, the apps, the reports (behind the grown-ups gate in the app; the signed-in account is the family's)
create or replace function public.kids_parent_cfg(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); r jsonb;
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  insert into public.kids_progress (user_id, email, parent_email) values (u, public._kids_email(), public._kids_email()) on conflict (user_id) do nothing;
  r := jsonb_build_object('daily', coalesce((p->'report'->>'daily')::boolean, false), 'weekly', coalesce((p->'report'->>'weekly')::boolean, true), 'monthly', coalesce((p->'report'->>'monthly')::boolean, true));
  update public.kids_progress set report = case when p ? 'report' then r else report end,
    rew = case when p ? 'rew' then public._kids_rew_merge(rew, (p->'rew') - 'earned') else rew end,
    lang = case when coalesce(p->>'lang', '') ~ '^[a-z]{2}$' then p->>'lang' else lang end, updated_at = now()
  where user_id = u;
  return jsonb_build_object('ok', true, 'report', (select report from public.kids_progress where user_id = u), 'rew', (select rew from public.kids_progress where user_id = u));
end $$;

-- the parent gave minutes (through Family Link / Screen Time / by hand): logged, never more than what is left to give
create or replace function public.kids_reward_give(p_mins int, p_app text, p_how text) returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); earned int; given int; n int := least(240, greatest(0, coalesce(p_mins, 0)));
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  select coalesce((select sum(v::text::int) from jsonb_each(coalesce(rew->'earned', '{}'::jsonb)) t(k, v)), 0) into earned from public.kids_progress where user_id = u;
  select coalesce(sum(mins), 0) into given from public.kids_rew_log where user_id = u and at > now() - interval '70 days';
  if n < 1 then return jsonb_build_object('ok', false, 'error', 'mins'); end if;
  if n > coalesce(earned, 0) - given then return jsonb_build_object('ok', false, 'error', 'not_earned', 'left', greatest(0, coalesce(earned, 0) - given)); end if;
  insert into public.kids_rew_log (user_id, mins, app, how) values (u, n, left(regexp_replace(coalesce(p_app, ''), '[<>]', '', 'g'), 24),
    case when p_how in ('family_link', 'screen_time', 'by_hand', 'other') then p_how else 'other' end);
  return jsonb_build_object('ok', true, 'left', coalesce(earned, 0) - given - n);
end $$;

create or replace function public.kids_reward_log() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('ok', auth.uid() is not null, 'log', coalesce((select jsonb_agg(jsonb_build_object('mins', mins, 'app', app, 'how', how, 'at', at) order by at desc) from (select * from public.kids_rew_log where user_id = auth.uid() order by at desc limit 60) z), '[]'::jsonb)) $$;

-- one report: the last day / 7 days / 30 days (new = now minus the snapshot before the window)
create or replace function public._kids_report(p_user uuid, p_kind text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare p record; n int := case p_kind when 'daily' then 1 when 'monthly' then 30 else 7 end; since text; base jsonb; v_mins int := 0; days int := 0; earned int := 0; k text; v jsonb;
  given int; games int; wins int;
begin
  select * into p from public.kids_progress where user_id = p_user; if not found then return null; end if;
  since := to_char((now() at time zone 'Europe/Brussels')::date - n, 'YYYY-MM-DD');
  for k, v in select * from jsonb_each(p.minutes) loop
    if k > since then v_mins := v_mins + coalesce(v::text::int, 0); if coalesce(v::text::int, 0) > 0 then days := days + 1; end if; end if;
  end loop;
  for k, v in select * from jsonb_each(coalesce(p.rew->'earned', '{}'::jsonb)) loop if k > since then earned := earned + coalesce(v::text::int, 0); end if; end loop;
  select coalesce(sum(l.mins), 0) into given from public.kids_rew_log l where l.user_id = p_user and (at at time zone 'Europe/Brussels')::date > since::date;
  select value into base from jsonb_each(coalesce(p.snaps, '{}'::jsonb)) where key <= since order by key desc limit 1;
  if base is null then select value into base from jsonb_each(coalesce(p.snaps, '{}'::jsonb)) order by key limit 1; end if;
  base := coalesce(base, '{"done": 0, "puzzles": 0, "games": 0}'::jsonb);
  games := greatest(0, coalesce((p.data->'bot'->>'total')::int, 0) - coalesce((base->>'games')::int, 0));
  select count(*) into wins from (select g from jsonb_array_elements(coalesce(p.data->'bot'->'games', '[]'::jsonb)) with ordinality t(g, i) order by i desc limit least(30, games)) z where z.g->>'res' = 'win';
  return jsonb_build_object('kind', p_kind, 'days_window', n, 'kid', p.kid_name, 'to', p.parent_email, 'opt', p.parent_opt, 'lang', p.lang, 'report', p.report,
    'minutes', v_mins, 'days', days, 'done', p.data->'done', 'done_total', jsonb_array_length(coalesce(p.data->'done', '[]'::jsonb)),
    'done_new', greatest(0, jsonb_array_length(coalesce(p.data->'done', '[]'::jsonb)) - coalesce((base->>'done')::int, 0)),
    'puzzles', coalesce((p.data->>'puzzles')::int, 0), 'puzzles_new', greatest(0, coalesce((p.data->>'puzzles')::int, 0) - coalesce((base->>'puzzles')::int, 0)),
    'games', games, 'wins', wins, 'bot_level', coalesce((p.data->'bot'->>'level')::int, 100),
    'reward_earned', earned, 'reward_given', given, 'apps', coalesce(p.rew->'apps', '[]'::jsonb), 'milestone_at', p.milestone_at);
end $$;

create or replace function public._kids_report_done(p_user uuid, p_kind text, p_status text, p_error text) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_kind = 'daily' then update public.kids_progress set daily_sent_at = now() where user_id = p_user;
  elsif p_kind = 'monthly' then update public.kids_progress set monthly_sent_at = now() where user_id = p_user;
  else perform public._kids_week_done(p_user, p_status, p_error); return; end if;
  insert into public.kids_mail_log (user_id, kind, to_email, status, error) select p_user, p_kind, parent_email, p_status, p_error from public.kids_progress where user_id = p_user;
end $$;

-- who gets a report of this kind now (opted in, this kind on, not sent in this period, used the app in this period)
create or replace function public._kids_report_due(p_kind text) returns setof uuid language sql stable security definer set search_path = public as $$
  select user_id from public.kids_progress
  where parent_opt and parent_email <> '' and coalesce((report->>p_kind)::boolean, p_kind <> 'daily')
    and case p_kind when 'daily' then (daily_sent_at is null or daily_sent_at < now() - interval '20 hours') and updated_at > now() - interval '1 day'
                    when 'monthly' then (monthly_sent_at is null or monthly_sent_at < now() - interval '25 days') and updated_at > now() - interval '31 days'
                    else (weekly_sent_at is null or weekly_sent_at < now() - interval '6 days') and updated_at > now() - interval '8 days' end
  limit 500 $$;

-- kids_state (LC125) gets the reward settings, the minutes given and the reports
create or replace function public.kids_rew_state() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare u uuid := auth.uid(); p record;
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  select * into p from public.kids_progress where user_id = u;
  if not found then return jsonb_build_object('ok', true, 'rew', '{}'::jsonb, 'given', 0, 'report', '{"daily": false, "weekly": true, "monthly": true}'::jsonb, 'lang', 'en'); end if;
  return jsonb_build_object('ok', true, 'rew', p.rew, 'report', p.report, 'lang', p.lang,
    'given', (select coalesce(sum(mins), 0) from public.kids_rew_log where user_id = u and at > now() - interval '70 days'));
end $$;

do $g$
declare f text;
begin
  foreach f in array array['public._kids_rew_merge(jsonb, jsonb)', 'public._kids_report(uuid, text)', 'public._kids_report_done(uuid, text, text, text)', 'public._kids_report_due(text)'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['public.kids_save(jsonb, int)', 'public.kids_parent_cfg(jsonb)', 'public.kids_reward_give(int, text, text)', 'public.kids_reward_log()', 'public.kids_rew_state()'] loop
    execute 'revoke all on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
end $g$;

-- the daily and the monthly report (the weekly one keeps its Sunday job, now with {kind: weekly})
do $c$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then return; end if;
  perform cron.unschedule(jobid) from cron.job where jobname in ('lc130-kids-daily', 'lc130-kids-monthly');
  perform cron.schedule('lc130-kids-daily', '37 17 * * *', $j$select net.http_post(url := 'https://wllljllajadiwjdsageu.supabase.co/functions/v1/kids-mail/cron', headers := jsonb_build_object('Content-Type', 'application/json', 'x-kids-key', (select decrypted_secret from vault.decrypted_secrets where name = 'kids_cron_key')), body := '{"kind": "daily"}'::jsonb, timeout_milliseconds := 60000)$j$);
  perform cron.schedule('lc130-kids-monthly', '37 8 1 * *', $j$select net.http_post(url := 'https://wllljllajadiwjdsageu.supabase.co/functions/v1/kids-mail/cron', headers := jsonb_build_object('Content-Type', 'application/json', 'x-kids-key', (select decrypted_secret from vault.decrypted_secrets where name = 'kids_cron_key')), body := '{"kind": "monthly"}'::jsonb, timeout_milliseconds := 60000)$j$);
exception when others then raise notice 'cron: %', sqlerrm;
end $c$;
