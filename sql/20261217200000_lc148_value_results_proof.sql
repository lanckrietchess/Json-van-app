-- 9.113.0 (LC148, asked by Kyenzo on 17 Dec 2026): no-account review on one of Kyenzo's games, the training-day reminder in the DM,
-- feedback per feature, the student review (video to the student + the "Student reviews" course), proof candidates -> the landing's
-- Proof Queue. Idempotent. Run after 20261217100000_lc146_lc147_translate_students_video.sql.

-- ---------- 1. no account: one of Kyenzo's own LOST games from when he was rated about the same (anon) ----------
-- A loss with a real mistake teaches the same thing as their own game would: what went wrong at that rating and how MSPC catches it.
-- my_master_games already stores "Opponent" instead of the opponent's name.
create or replace function public.lc148_demo_game(p_rating int) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r record; w int; t int := greatest(300, least(2100, coalesce(p_rating, 1000)));
begin
  foreach w in array array[60, 120, 250, 600] loop
    select g.id, g.pgn, g.color, g.my_rating, g.opening, g.end_time into r
      from public.my_master_games g
      where g.result = 'loss' and (g.blunder + g.mistake) > 0 and g.plies between 20 and 160 and g.my_rating between t - w and t + w
        and g.pgn is not null
      order by random() limit 1;
    exit when r.id is not null;
  end loop;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'none'); end if;
  -- no game address: a Link (or a Site that is an address) leads to the opponent's name
  return jsonb_build_object('ok', true, 'id', r.id, 'pgn', regexp_replace(regexp_replace(r.pgn, '\[Link "[^"]*"\]\s*', '', 'g'), '\[([A-Za-z]+) "https?://[^"]*"\]\s*', '', 'g'), 'color', r.color, 'rating', r.my_rating, 'opening', coalesce(r.opening, ''),
    'date', to_char(r.end_time, 'YYYY-MM-DD'));
end $$;

-- the funnel step of the no-account road (lc94): dm_demo
do $fs$ begin
  if to_regclass('public.lc94_funnel') is not null then
    alter table public.lc94_funnel drop constraint if exists lc94_funnel_step;
    alter table public.lc94_funnel add constraint lc94_funnel_step check (step in ('landing','iab_open','first_open','name_entered','first_review_done','signed_in',
      'install','day2_return','paywall_seen','checkout_started','paid','day7_return','day30_return','kids_visit','kids_start','kids_active3','calm_start','calm_active3',
      'arm_app','arm_landing','dm_open','dm_claim','gate_seen','gate_install','gate_skip','app_tour_done','plan_seen','pro_tour_done','dm_demo'));
  end if;
end $fs$;

-- ---------- 2. the training-day reminder in the DM (3.1) ----------
create table if not exists public.lc148_sched (
  device text primary key check (device ~ '^[A-Za-z0-9_-]{8,64}$'),
  uid uuid,
  token text,
  days int[] not null default '{}',
  tz_min int not null default 60 check (tz_min between -840 and 840),
  hour int not null default 17 check (hour between 6 and 22),
  wp text not null default '' check (char_length(wp) <= 120),
  sessions jsonb not null default '[]'::jsonb,
  on_ boolean not null default true,
  last_day date,
  updated_at timestamptz not null default now());
alter table public.lc148_sched enable row level security;
revoke all on public.lc148_sched from public, anon, authenticated;

create or replace function public.lc148_sched_set(p_device text, p_token text, p_days int[], p_tz int, p_wp text, p_sessions jsonb, p_on boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare d int[]; tok text := null;
begin
  if coalesce(p_device, '') !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  select coalesce(array_agg(distinct x order by x), '{}') into d from unnest(coalesce(p_days, '{}'::int[])) x where x between 0 and 6;
  if array_length(d, 1) > 7 then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if coalesce(p_token, '') ~ '^[A-Za-z0-9_-]{8,24}$' and exists (select 1 from public.lc126_invites where token = p_token) then tok := p_token; end if;
  insert into public.lc148_sched(device, uid, token, days, tz_min, wp, sessions, on_)
  values (p_device, auth.uid(), tok, d, greatest(-840, least(840, coalesce(p_tz, 60))), left(coalesce(p_wp, ''), 120),
    case when jsonb_typeof(p_sessions) = 'array' and octet_length(p_sessions::text) < 2000 then p_sessions else '[]'::jsonb end, coalesce(p_on, true))
  on conflict (device) do update set uid = coalesce(auth.uid(), lc148_sched.uid), token = coalesce(tok, lc148_sched.token), days = excluded.days,
    tz_min = excluded.tz_min, wp = excluded.wp, sessions = excluded.sessions, on_ = excluded.on_, updated_at = now();
  return jsonb_build_object('ok', true, 'days', to_jsonb(d));
end $$;

-- one message on each chosen training day, after the chosen hour in the person's own time; never twice a day, never to the owner
create or replace function public.lc148_sched_tick() returns int language plpgsql security definer set search_path = public as $$
declare s record; loc timestamp; ses jsonb; i int; body text; n int := 0; title text;
begin
  for s in select * from public.lc148_sched where on_ and array_length(days, 1) > 0 and (uid is not null or token is not null) loop
    loc := (now() at time zone 'UTC') + make_interval(mins => s.tz_min);
    continue when not (extract(dow from loc)::int = any(s.days));
    continue when extract(hour from loc)::int < s.hour;
    continue when s.last_day is not null and s.last_day >= loc::date;
    continue when s.uid is not null and exists (select 1 from auth.users u where u.id = s.uid and public._lc139_admin_email(u.email));
    i := array_position(s.days, extract(dow from loc)::int);
    ses := s.sessions -> (i - 1);
    title := coalesce(ses ->> 'title', case i when 1 then 'Think' when 2 then 'Theory' else 'Play + Trim' end);
    body := 'Training day. Today: ' || title || ', about ' || coalesce(nullif(ses ->> 'min', ''), '20') || ' minutes.'
      || case when s.wp <> '' then E'\nYour Working Point: ' || s.wp || '.' else '' end;
    begin
      if s.token is not null then
        perform public._lc129_deliver(s.token, 'schedule', body, jsonb_build_object('label', 'Open today''s session', 'href', '#schedule'), 'sent');
      else
        insert into public.lc72_msgs(user_id, from_owner, kind, body, cta) values (s.uid, true, 'auto', body, jsonb_build_object('label', 'Open today''s session', 'href', '#schedule'));
      end if;
      n := n + 1;
    exception when others then null;
    end;
    update public.lc148_sched set last_day = loc::date where device = s.device;
  end loop;
  return n;
end $$;

-- ---------- 3. feedback per feature (7.1) ----------
alter table public.lc141_feedback add column if not exists feature text;
create or replace function public.lc148_feedback(p_device text, p_token text, p_feature text, p_rating int, p_text text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if coalesce(p_device, '') !~ '^[A-Za-z0-9_-]{8,64}$' or coalesce(p_feature, '') !~ '^[a-z0-9_-]{2,24}$' then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if p_rating is null or p_rating not between 1 and 5 then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if exists (select 1 from public.lc141_feedback where device = p_device and feature = p_feature) then return jsonb_build_object('ok', true, 'dup', true); end if;
  if (select count(*) from public.lc141_feedback where device = p_device and created_at > now() - interval '1 day') >= 6 then
    return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
  insert into public.lc141_feedback(device, uid, token, rating, improve, feature)
  values (p_device, auth.uid(), case when coalesce(p_token, '') ~ '^[A-Za-z0-9_-]{8,24}$' then p_token end, p_rating,
    left(regexp_replace(coalesce(p_text, ''), '[\u0000-\u0008\u000b-\u001f<>]', ' ', 'g'), 600), p_feature);
  return jsonb_build_object('ok', true);
end $$;

-- ---------- 4. the student review: the video to the student + the "Student reviews" course (6.2, 8.2) ----------
create or replace function public.lc148_review_send(p_moment bigint, p_url text, p_title text, p_note text) returns jsonb language plpgsql security definer set search_path = public as $$
declare m record; g record; b text; to_ text := 'none'; item bigint; ttl text;
begin
  perform public._lc_require_admin();
  if coalesce(p_url, '') !~ '^https://[A-Za-z0-9.-]+\.supabase\.co/storage/v1/object/public/lc147-videos/[A-Za-z0-9/_.-]{8,200}$'
     and coalesce(p_url, '') !~ '^https://(www\.)?(youtube\.com/(watch\?v=|live/|shorts/)|youtu\.be/)[A-Za-z0-9_-]{6,20}([?&][A-Za-z0-9_=&-]*)?$' then
    return jsonb_build_object('ok', false, 'error', 'bad_url'); end if;
  select * into m from public.lc147_moments where id = p_moment;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  select * into g from public.lc147_games where id = m.game_id;
  b := left(regexp_replace(coalesce(p_note, ''), '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g'), 1500);
  if btrim(b) = '' then
    b := 'I reviewed one of your games on stream: your mistakes, what to think instead, and how to fix them. Watch it here.'
      || E'\n\nMay I show your name with it in my content? Switch on "Use my chess username" in the bar at the top of this chat. If you leave it off, you stay anonymous.';
  end if;
  if g.token is not null then
    if public._lc129_deliver(g.token, 'owner', b, jsonb_build_object('video', p_url, 'label', 'Watch my review'), 'sent') is not null then to_ := 'dm'; end if;
  elsif g.uid is not null then
    insert into public.lc72_msgs(user_id, from_owner, kind, body, cta) values (g.uid, true, 'chat', b, jsonb_build_object('video', p_url, 'label', 'Watch my review'));
    to_ := 'chat';
  end if;
  ttl := left(coalesce(nullif(btrim(p_title), ''), 'Student review' || coalesce(': ' || nullif(g.opening, ''), '') || coalesce(' (' || g.rating || ')', '')), 120);
  if to_regclass('public.rv_items') is not null then
    insert into public.rv_items(title, category, level, summary, video_url, pgn, visible, sort)
    values (ttl, 'Student reviews', case when g.rating is null then '' when g.rating < 1000 then '0-1000' when g.rating < 1400 then '1000-1400'
      when g.rating < 1800 then '1400-1800' else '1800+' end, left(coalesce(m.san, '') || coalesce(' (better: ' || nullif(m.best, '') || ')', ''), 300), p_url, g.pgn, true, 0)
    returning id into item;
  end if;
  update public.lc147_moments set used_at = coalesce(used_at, now()) where game_id = g.id;
  return jsonb_build_object('ok', true, 'to', to_, 'item', item);
end $$;

-- ---------- 5. proof candidates (8.3): measured results, with the person's permission, wait for Kyenzo ----------
create table if not exists public.lc148_proof (
  id bigserial primary key,
  device text not null,
  uid uuid,
  token text,
  kind text not null check (kind in ('elo', 'fixed', 'progress', 'graduate')),
  name text not null default '' check (char_length(name) <= 40),
  site text not null default '' check (site in ('', 'chesscom', 'lichess', 'other')),
  start_r int, peak_r int, days int,
  body text not null default '' check (char_length(body) <= 600),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  item_id bigint,
  created_at timestamptz not null default now(),
  decided_at timestamptz);
create index if not exists lc148_proof_status on public.lc148_proof(status, created_at desc);
alter table public.lc148_proof enable row level security;
revoke all on public.lc148_proof from public, anon, authenticated;

create or replace function public.lc148_proof_add(p_device text, p_token text, p_kind text, p_data jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare c public.lc141_consent; hasc boolean := false; nm text := ''; d jsonb := coalesce(p_data, '{}'::jsonb); s int; p int;
begin
  if coalesce(p_device, '') !~ '^[A-Za-z0-9_-]{8,64}$' or p_kind not in ('elo', 'fixed', 'progress', 'graduate') then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if exists (select 1 from public.lc94_excluded where aid = p_device) then return jsonb_build_object('ok', true, 'skipped', 'excluded'); end if;
  select * into c from public.lc141_consent where device = p_device;
  hasc := found;
  if hasc and not c.master then return jsonb_build_object('ok', false, 'error', 'no_consent'); end if;
  if exists (select 1 from public.lc148_proof where device = p_device and kind = p_kind and created_at > now() - interval '7 days') then return jsonb_build_object('ok', true, 'dup', true); end if;
  if hasc and c.username and coalesce(d ->> 'name', '') ~ '^[A-Za-z0-9_-]{2,30}$' then nm := d ->> 'name'; end if;
  s := case when (d ->> 'start') ~ '^[0-9]{3,4}$' then (d ->> 'start')::int end;
  p := case when (d ->> 'peak') ~ '^[0-9]{3,4}$' then (d ->> 'peak')::int end;
  insert into public.lc148_proof(device, uid, token, kind, name, site, start_r, peak_r, days, body)
  values (p_device, auth.uid(), case when coalesce(p_token, '') ~ '^[A-Za-z0-9_-]{8,24}$' then p_token end, p_kind, nm,
    case when d ->> 'site' in ('chesscom', 'lichess') then d ->> 'site' else '' end, s, p,
    case when (d ->> 'days') ~ '^[0-9]{1,4}$' then (d ->> 'days')::int end,
    left(regexp_replace(coalesce(d ->> 'body', ''), '[\u0000-\u0008\u000b-\u001f<>]', ' ', 'g'), 600));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.lc148_proof_list(p_status text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true, 'items', coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from (
      select id, kind, name, site, start_r, peak_r, days, body, status, created_at, item_id from public.lc148_proof
      where status = coalesce(nullif(p_status, ''), 'pending') order by created_at desc limit 100) x), '[]'::jsonb),
    'pending', (select count(*) from public.lc148_proof where status = 'pending'));
end $$;

-- approve = one card in the landing's Proof Queue (lc72_land_items kind 'proof', visible); the name only when the person allowed it
create or replace function public.lc148_proof_decide(p_id bigint, p_ok boolean, p_body text) returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.lc148_proof; item bigint; b text;
begin
  perform public._lc_require_admin();
  select * into r from public.lc148_proof where id = p_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if r.status <> 'pending' then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  if not coalesce(p_ok, false) then
    update public.lc148_proof set status = 'rejected', decided_at = now() where id = p_id;
    return jsonb_build_object('ok', true, 'status', 'rejected');
  end if;
  b := left(coalesce(nullif(btrim(p_body), ''), r.body), 1200);
  insert into public.lc72_land_items(kind, visible, pinned, sort, name, role, site, start_r, peak_r, days, body)
  values ('proof', true, false, 0, coalesce(nullif(r.name, ''), 'A Lanckriet Chess member'), 'Member, measured in the app', r.site, r.start_r, r.peak_r, r.days, b)
  returning id into item;
  update public.lc148_proof set status = 'approved', decided_at = now(), item_id = item, body = b where id = p_id;
  return jsonb_build_object('ok', true, 'status', 'approved', 'item', item);
end $$;

-- ---------- 6. one fact in the book downsell: the same story as everywhere else (304 -> 2105, less than 3 years) ----------
do $f$ begin
  if to_regclass('public.lc129_cfg') is not null then
    update public.lc129_cfg set settings = jsonb_set(coalesce(settings, '{}'::jsonb), '{lc135}', coalesce(settings -> 'lc135', '{}'::jsonb)
      || jsonb_build_object('downsell_body', 'No problem at all, {name}. If Pro is not for you right now, start with my book "The 2000+ Blueprint" for EUR 9.99: my whole story from 304 to 2105 in less than 3 years, every system explained (Triple-T, MSPC, Working Points) and how to use them in your own training.'))
    where id = 1 and coalesce(settings -> 'lc135' ->> 'downsell_body', '') = '';
  end if;
end $f$;

-- ---------- grants and the clock ----------
revoke all on function public.lc148_demo_game(int), public.lc148_sched_set(text, text, int[], int, text, jsonb, boolean), public.lc148_sched_tick(),
  public.lc148_feedback(text, text, text, int, text), public.lc148_review_send(bigint, text, text, text), public.lc148_proof_add(text, text, text, jsonb),
  public.lc148_proof_list(text), public.lc148_proof_decide(bigint, boolean, text) from public;
grant execute on function public.lc148_demo_game(int), public.lc148_sched_set(text, text, int[], int, text, jsonb, boolean), public.lc148_feedback(text, text, text, int, text),
  public.lc148_proof_add(text, text, text, jsonb) to anon, authenticated;
revoke execute on function public.lc148_sched_tick(), public.lc148_review_send(bigint, text, text, text), public.lc148_proof_list(text),
  public.lc148_proof_decide(bigint, boolean, text) from anon;
grant execute on function public.lc148_review_send(bigint, text, text, text), public.lc148_proof_list(text), public.lc148_proof_decide(bigint, boolean, text) to authenticated;
do $c$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'lc148-sched';
    perform cron.schedule('lc148-sched', '7,37 * * * *', 'select public.lc148_sched_tick()');
  end if;
end $c$;
