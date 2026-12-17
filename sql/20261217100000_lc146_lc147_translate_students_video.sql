-- 9.112.0 (LC146 + LC147, asked by Kyenzo on 17 Dec 2026).
-- 1. lc146_tr_cache: the automatic DM messages in the person's language. The app asks the cache first (lc146_tr_get, anon); what is
--    missing goes to the Edge Function `translate`, which translates ONLY texts that really are automatic messages (_lc146_tr_known:
--    a line of an automatic guest message or an automatic coach-chat message of the last 60 days) and stores them (_lc146_tr_put).
--    Kyenzo's own messages and the person's own messages are never translated (the app keeps them as they are).
-- 2. lc147_games / lc147_moments: the analysed games of the players reach Kyenzo for content (with the content permission of LC141:
--    games on by default; the chess username only when the person switched it on). Opponent names never leave the device.
--    The Creator Studio picks a good or a bad moment (lc147_pick), buyers first (Pro / VIP, a book, a token pack, the Review Vault).
-- 3. lc126_invites.plan (+ plan_snap_at): a small snapshot of the person's training schedule (rating estimate, leaks, mistakes), so Kyenzo can record
--    a framework video for them (#fw-record) and send it into their DM (lc147_send_video -> the guest thread or the coach chat).
-- 4. storage bucket lc147-videos (public read by an unguessable name, owner-only writes).

-- ================= 1. translations =================
create table if not exists public.lc146_tr_cache (
  lang text not null check (lang ~ '^[a-z]{2,3}$'),
  h text not null,
  src text not null check (char_length(src) <= 1000),
  out text not null check (char_length(out) <= 3000),
  provider text not null default '',
  at timestamptz not null default now(),
  primary key (lang, h));
alter table public.lc146_tr_cache enable row level security;
revoke all on public.lc146_tr_cache from public, anon, authenticated;

create or replace function public.lc146_tr_get(p_lang text, p_texts text[]) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare o jsonb := '{}'::jsonb; t text; r text;
begin
  if coalesce(p_lang, '') !~ '^[a-z]{2,3}$' or p_lang = 'en' then return jsonb_build_object('ok', false, 'error', 'bad_lang'); end if;
  foreach t in array coalesce(p_texts[1:40], '{}'::text[]) loop
    if t is null or char_length(t) > 1000 then continue; end if;
    select out into r from public.lc146_tr_cache where lang = p_lang and h = md5(t);
    if r is not null then o := o || jsonb_build_object(t, r); end if;
  end loop;
  return jsonb_build_object('ok', true, 'out', o);
end $$;

-- only automatic messages are worth translating (and the function can never be used as a free translation service)
create or replace function public._lc146_tr_known(p_texts text[]) returns text[] language plpgsql stable security definer set search_path = public as $$
declare t text; ok text[] := '{}';
begin
  foreach t in array coalesce(p_texts[1:40], '{}'::text[]) loop
    if t is null or char_length(t) < 4 or char_length(t) > 1000 then continue; end if;
    if exists (select 1 from public.lc129_guest g where g.created_at > now() - interval '60 days' and g.from_owner and g.kind not in ('chat', 'owner', 'import') and position(t in g.body) > 0)
       or (to_regclass('public.lc72_msgs') is not null and exists (select 1 from public.lc72_msgs m where m.created_at > now() - interval '60 days' and m.from_owner and m.kind = 'auto' and position(t in m.body) > 0))
       or exists (select 1 from public.lc72_auto a where position(t in a.body) > 0)
    then ok := ok || t; end if;
  end loop;
  return ok;
end $$;

create or replace function public._lc146_tr_put(p_lang text, p_rows jsonb, p_provider text) returns int language plpgsql security definer set search_path = public as $$
declare k text; v text; n int := 0;
begin
  if coalesce(p_lang, '') !~ '^[a-z]{2,3}$' or jsonb_typeof(coalesce(p_rows, 'null'::jsonb)) <> 'object' then return 0; end if;
  for k, v in select key, value from jsonb_each_text(p_rows) loop
    if char_length(k) between 1 and 1000 and char_length(coalesce(v, '')) between 1 and 3000 then
      insert into public.lc146_tr_cache(lang, h, src, out, provider) values (p_lang, md5(k), k, v, left(coalesce(p_provider, ''), 20))
      on conflict (lang, h) do update set out = excluded.out, provider = excluded.provider, at = now();
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

-- ================= 2. the players' games for Kyenzo's content =================
create table if not exists public.lc147_games (
  id bigserial primary key,
  device text not null check (device ~ '^[A-Za-z0-9_-]{8,64}$'),
  uid uuid,
  token text,
  game_key text not null check (char_length(game_key) between 3 and 120),
  site text not null default '' check (site in ('', 'chesscom', 'lichess', 'pgn')),
  username text,
  rating int,
  color text not null default 'w' check (color in ('w', 'b')),
  result text not null default '' check (result in ('', 'win', 'loss', 'draw')),
  opening text not null default '',
  played_at timestamptz,
  pgn text not null check (char_length(pgn) between 20 and 20000),
  created_at timestamptz not null default now(),
  unique (device, game_key));
create index if not exists lc147_games_uid on public.lc147_games(uid);
create index if not exists lc147_games_token on public.lc147_games(token);
alter table public.lc147_games enable row level security;
revoke all on public.lc147_games from public, anon, authenticated;

create table if not exists public.lc147_moments (
  id bigserial primary key,
  game_id bigint not null references public.lc147_games(id) on delete cascade,
  ply int not null check (ply between 0 and 600),
  fen text not null check (char_length(fen) between 20 and 100),
  san text not null default '' check (char_length(san) <= 12),
  best text not null default '' check (char_length(best) <= 12),
  kind text not null check (kind in ('good', 'bad')),
  loss int not null default 0,
  letter text not null default '' check (letter in ('', 'M', 'S', 'P', 'C', 'T')),
  phase text not null default '' check (phase in ('', 'opening', 'middlegame', 'endgame')),
  used_at timestamptz,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (game_id, ply));
create index if not exists lc147_moments_pick on public.lc147_moments(kind, used_at, hidden);
alter table public.lc147_moments enable row level security;
revoke all on public.lc147_moments from public, anon, authenticated;

-- the player's side gets the username (only with permission) or "Student"; the opponent is always "Opponent"
create or replace function public._lc147_clean_pgn(p_pgn text, p_color text, p_name text) returns text language plpgsql immutable as $$
declare s text := left(coalesce(p_pgn, ''), 20000);
begin
  s := regexp_replace(s, '\[(White|Black|WhiteFideId|BlackFideId|WhiteTitle|BlackTitle|Link|Site|Annotator)\s+"[^"]*"\]\s*', '', 'g');
  s := '[White "' || case when p_color = 'w' then coalesce(nullif(p_name, ''), 'Student') else 'Opponent' end || '"]' || E'\n'
    || '[Black "' || case when p_color = 'b' then coalesce(nullif(p_name, ''), 'Student') else 'Opponent' end || '"]' || E'\n' || s;
  return left(s, 20000);
end $$;

create or replace function public.lc147_put(p_device text, p_token text, p_games jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare c public.lc141_consent; has_c boolean := false; tok text := null; g jsonb; m jsonb; gid bigint; name text := null; n int := 0; k int := 0; total int; col text;
begin
  if coalesce(p_device, '') !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  if jsonb_typeof(coalesce(p_games, 'null'::jsonb)) <> 'array' then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  select * into c from public.lc141_consent where device = p_device;
  has_c := found;
  if has_c and (not c.master or not c.game) then return jsonb_build_object('ok', false, 'error', 'no_consent'); end if;
  if coalesce(p_token, '') ~ '^[A-Za-z0-9_-]{8,24}$' and exists (select 1 from public.lc126_invites where token = p_token) then tok := p_token; end if;
  select count(*) into total from public.lc147_games where device = p_device;
  for g in select value from jsonb_array_elements(p_games) limit 20 loop
    exit when total >= 300;
    col := case when g ->> 'color' = 'b' then 'b' else 'w' end;
    name := case when has_c and c.username and coalesce(g ->> 'username', '') ~ '^[A-Za-z0-9_-]{2,30}$' then g ->> 'username' end;
    if char_length(coalesce(g ->> 'pgn', '')) < 20 or coalesce(g ->> 'key', '') !~ '^[A-Za-z0-9:_.-]{3,120}$' then continue; end if;
    insert into public.lc147_games(device, uid, token, game_key, site, username, rating, color, result, opening, played_at, pgn)
    values (p_device, auth.uid(), tok, g ->> 'key',
      case when g ->> 'site' in ('chesscom', 'lichess', 'pgn') then g ->> 'site' else '' end, name,
      case when (g ->> 'rating') ~ '^[0-9]{2,4}$' then (g ->> 'rating')::int end, col,
      case when g ->> 'result' in ('win', 'loss', 'draw') then g ->> 'result' else '' end,
      left(coalesce(g ->> 'opening', ''), 60),
      case when (g ->> 't') ~ '^[0-9]{10,13}$' then to_timestamp((g ->> 't')::bigint / 1000.0) end,
      public._lc147_clean_pgn(g ->> 'pgn', col, name))
    on conflict (device, game_key) do update set uid = coalesce(auth.uid(), lc147_games.uid), token = coalesce(tok, lc147_games.token), username = excluded.username
    returning id into gid;
    total := total + 1; n := n + 1;
    for m in select value from jsonb_array_elements(coalesce(g -> 'moments', '[]'::jsonb)) limit 4 loop
      if coalesce(m ->> 'fen', '') !~ '^[1-8pnbrqkPNBRQK/]+ [wb] ' or (m ->> 'ply') !~ '^[0-9]{1,3}$' then continue; end if;
      insert into public.lc147_moments(game_id, ply, fen, san, best, kind, loss, letter, phase)
      values (gid, (m ->> 'ply')::int, left(m ->> 'fen', 100), left(coalesce(m ->> 'san', ''), 12), left(coalesce(m ->> 'best', ''), 12),
        case when m ->> 'kind' = 'good' then 'good' else 'bad' end, coalesce(nullif(regexp_replace(coalesce(m ->> 'loss', '0'), '[^0-9]', '', 'g'), '')::int, 0),
        case when m ->> 'k' in ('M', 'S', 'P', 'C', 'T') then m ->> 'k' else '' end,
        case when m ->> 'ph' in ('opening', 'middlegame', 'endgame') then m ->> 'ph' else '' end)
      on conflict (game_id, ply) do nothing;
      k := k + 1;
    end loop;
  end loop;
  return jsonb_build_object('ok', true, 'games', n, 'moments', k);
end $$;

-- who bought something (Pro / VIP licence, a Payment Link purchase, a book, a token pack, the Review Vault): first in the queue
create or replace function public._lc147_email(p_uid uuid, p_token text) returns text language sql stable security definer set search_path = public as $$
  select lower(coalesce((select email from auth.users where id = p_uid),
    (select claimed_email from public.lc126_invites where token = p_token)))::text $$;

create or replace function public._lc147_buyer(p_email text) returns text language plpgsql stable security definer set search_path = public as $$
begin
  if coalesce(p_email, '') = '' then return null; end if;
  if to_regclass('public.licenses') is not null and exists (select 1 from public.licenses where lower(email) = p_email and tier >= 3 and not coalesce(revoked, false)) then return 'VIP'; end if;
  if to_regclass('public.licenses') is not null and exists (select 1 from public.licenses where lower(email) = p_email and tier >= 2 and not coalesce(revoked, false)) then return 'Pro'; end if;
  if to_regclass('public.lc45_payment_events') is not null and exists (select 1 from public.lc45_payment_events where lower(email) = p_email) then return 'Bought'; end if;
  if to_regclass('public.lc70_grants') is not null and exists (select 1 from public.lc70_grants where lower(email) = p_email and coalesce(amount_cents, 0) > 0) then return 'Book'; end if;
  if to_regclass('public.lc36_token_credits') is not null and exists (select 1 from public.lc36_token_credits where lower(email) = p_email and coalesce(amount_cents, 0) > 0) then return 'Tokens'; end if;
  return null;
end $$;

create or replace function public.lc147_pick(p_kind text, p_buyers_first boolean, p_exclude_used boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare r record;
begin
  perform public._lc_require_admin();
  select * into r from (
    select m.*, g.pgn, g.color, g.rating, g.opening, g.username, g.site, g.result, g.played_at,
      public._lc147_buyer(public._lc147_email(g.uid, g.token)) as buyer
    from public.lc147_moments m join public.lc147_games g on g.id = m.game_id
    where m.kind = case when p_kind = 'good' then 'good' else 'bad' end and not m.hidden
      and (not coalesce(p_exclude_used, true) or m.used_at is null)
    order by m.created_at desc limit 400) x
  order by case when coalesce(p_buyers_first, true) and x.buyer is not null then 0 else 1 end,
    case when x.kind = 'bad' then -x.loss else 0 end, random()
  limit 1;
  if r.id is null then return jsonb_build_object('ok', true, 'empty', true,
    'counts', (select jsonb_build_object('good', count(*) filter (where kind = 'good' and used_at is null and not hidden), 'bad', count(*) filter (where kind = 'bad' and used_at is null and not hidden)) from public.lc147_moments)); end if;
  return jsonb_build_object('ok', true, 'id', r.id, 'kind', r.kind, 'ply', r.ply, 'fen', r.fen, 'san', r.san, 'best', r.best, 'loss', r.loss, 'k', r.letter, 'phase', r.phase,
    'pgn', r.pgn, 'color', r.color, 'rating', r.rating, 'opening', r.opening, 'name', r.username, 'site', r.site, 'result', r.result, 'played_at', r.played_at, 'buyer', r.buyer,
    'counts', (select jsonb_build_object('good', count(*) filter (where kind = 'good' and used_at is null and not hidden), 'bad', count(*) filter (where kind = 'bad' and used_at is null and not hidden)) from public.lc147_moments));
end $$;

create or replace function public.lc147_mark(p_id bigint, p_what text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  if p_what = 'used' then update public.lc147_moments set used_at = coalesce(used_at, now()) where id = p_id;
  elsif p_what = 'hide' then update public.lc147_moments set hidden = true where id = p_id;
  elsif p_what = 'unuse' then update public.lc147_moments set used_at = null where id = p_id;
  else return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  return jsonb_build_object('ok', found);
end $$;

-- ================= 3. the schedule snapshot and the framework video =================
alter table public.lc126_invites add column if not exists plan jsonb;
-- (not plan_at: LC138 uses that column for the time its schedule message was posted)
alter table public.lc126_invites add column if not exists plan_snap_at timestamptz;
alter table public.lc126_invites add column if not exists video_at timestamptz;

create or replace function public.lc147_plan_put(p_token text, p_device text, p_plan jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if coalesce(p_token, '') !~ '^[A-Za-z0-9_-]{8,24}$' then return jsonb_build_object('ok', false, 'error', 'bad_token'); end if;
  if jsonb_typeof(coalesce(p_plan, 'null'::jsonb)) <> 'object' or octet_length(p_plan::text) > 20000 then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  update public.lc126_invites set plan = p_plan, plan_snap_at = now() where token = p_token and (plan_snap_at is null or plan_snap_at < now() - interval '2 minutes');
  return jsonb_build_object('ok', true, 'saved', found);
end $$;

create or replace function public.lc147_plan_get(p_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare i public.lc126_invites;
begin
  perform public._lc_require_admin();
  select * into i from public.lc126_invites where token = p_token;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  return jsonb_build_object('ok', true, 'name', i.name, 'username', i.username, 'site', i.site, 'plan', i.plan, 'plan_at', i.plan_snap_at, 'video_at', i.video_at, 'claimed', i.claimed_uid is not null);
end $$;

create or replace function public.lc147_send_video(p_token text, p_url text, p_note text) returns jsonb language plpgsql security definer set search_path = public as $$
declare b text := left(regexp_replace(coalesce(p_note, ''), '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g'), 1500);
begin
  perform public._lc_require_admin();
  if coalesce(p_url, '') !~ '^https://[A-Za-z0-9.-]+\.supabase\.co/storage/v1/object/public/lc147-videos/[A-Za-z0-9/_.-]{8,200}$' then return jsonb_build_object('ok', false, 'error', 'bad_url'); end if;
  if btrim(b) = '' then b := 'I recorded a short video about your training schedule: your mistakes, and how we fix them.'; end if;
  if public._lc129_deliver(p_token, 'owner', b, jsonb_build_object('video', p_url, 'label', 'Watch my video'), 'sent') is null then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  update public.lc126_invites set video_at = now(), owner_unread = 0 where token = p_token;
  return jsonb_build_object('ok', true);
end $$;

-- ================= 4. the video bucket (Supabase only) =================
do $s$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('lc147-videos', 'lc147-videos', true, 52428800, array['video/webm', 'video/mp4'])
    on conflict (id) do update set public = true, file_size_limit = 52428800, allowed_mime_types = array['video/webm', 'video/mp4'];
    execute 'drop policy if exists lc147_videos_write on storage.objects';
    execute 'create policy lc147_videos_write on storage.objects for insert to authenticated with check (bucket_id = ''lc147-videos'' and public.is_admin())';
  end if;
end $s$;

-- ================= grants =================
revoke all on function public._lc146_tr_known(text[]), public._lc146_tr_put(text, jsonb, text), public._lc147_clean_pgn(text, text, text),
  public._lc147_email(uuid, text), public._lc147_buyer(text) from public, anon, authenticated;
revoke all on function public.lc146_tr_get(text, text[]), public.lc147_put(text, text, jsonb), public.lc147_plan_put(text, text, jsonb),
  public.lc147_pick(text, boolean, boolean), public.lc147_mark(bigint, text), public.lc147_plan_get(text), public.lc147_send_video(text, text, text) from public;
grant execute on function public.lc146_tr_get(text, text[]), public.lc147_put(text, text, jsonb), public.lc147_plan_put(text, text, jsonb) to anon, authenticated;
revoke execute on function public.lc147_pick(text, boolean, boolean), public.lc147_mark(bigint, text), public.lc147_plan_get(text), public.lc147_send_video(text, text, text) from anon;
grant execute on function public.lc147_pick(text, boolean, boolean), public.lc147_mark(bigint, text), public.lc147_plan_get(text), public.lc147_send_video(text, text, text) to authenticated;
do $g$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public._lc146_tr_known(text[]), public._lc146_tr_put(text, jsonb, text) to service_role;
  end if;
end $g$;
