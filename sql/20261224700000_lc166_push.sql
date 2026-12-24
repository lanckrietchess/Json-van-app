-- LC166 (9.127.0, asked by Kyenzo on 24 Dec 2026): the coach writes first, also when the app is closed (Web Push).
--   * lc166_subs: one row per device that said yes in its browser: the push address, whose games to follow, which messages it wants. No grants.
--   * lc166_keys: the key pair of this app, made by the Edge Function `push` on its first run; the browser only ever gets the public half (lc166_pub).
--   * lc166_log: what was sent (30 days), for the 3-a-day limit and the owner's numbers.
--   * the job lc166-push calls the function every 5 minutes with the vault secret lc166_cron_key.
-- Only the push services of the browsers are accepted as an address, so the function can never be used to call another site.
-- Safe to run more than once. Run after 20261224400000_lc164_delete_everything.sql (a deleted account takes its devices along: trigger below).

create table if not exists public.lc166_keys (id int primary key check (id = 1), pub text not null, jwk jsonb not null, made_at timestamptz not null default now());
create table if not exists public.lc166_subs (
  id bigserial primary key,
  endpoint text not null unique check (char_length(endpoint) between 20 and 1000),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{16,40}$'),
  device text not null, uid uuid, token text, owner boolean not null default false,
  site text not null default '' check (site in ('', 'chesscom', 'lichess')),
  username text not null default '' check (username = '' or username ~ '^[A-Za-z0-9_-]{2,40}$'),
  games boolean not null default true, messages boolean not null default true,
  tz text not null default 'Europe/Brussels' check (char_length(tz) <= 60),
  last_game_at timestamptz not null default now(), last_msg_at timestamptz not null default now(), next_at timestamptz not null default now(),
  hello_at timestamptz, last_ok timestamptz, fails int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists lc166_subs_due on public.lc166_subs (next_at) where games and username <> '';
create index if not exists lc166_subs_dev on public.lc166_subs (device);
create table if not exists public.lc166_log (id bigserial primary key, sub bigint not null, kind text not null, status int not null default 0, at timestamptz not null default now());
create index if not exists lc166_log_sub on public.lc166_log (sub, kind, at desc);
alter table public.lc166_keys enable row level security; alter table public.lc166_subs enable row level security; alter table public.lc166_log enable row level security;
revoke all on public.lc166_keys, public.lc166_subs, public.lc166_log from public, anon, authenticated;

create or replace function public._lc166_host_ok(p text) returns boolean language sql immutable set search_path = public as $$
  select coalesce(p ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/', false) $$;

-- the public half of the key (the app needs it to ask the browser for a push address); not made yet = the app shows nothing
create or replace function public.lc166_pub() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('ok', true, 'key', pub) from public.lc166_keys where id = 1), jsonb_build_object('ok', false, 'error', 'not_ready')) $$;

create or replace function public._lc166_view(s public.lc166_subs) returns jsonb language sql immutable set search_path = public as $$
  select jsonb_build_object('ok', true, 'on', true, 'games', s.games, 'messages', s.messages, 'site', s.site, 'username', s.username) $$;

-- switch on / change: the device itself (anon or signed in)
create or replace function public.lc166_sub(p_device text, p_token text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := left(coalesce(p ->> 'endpoint', ''), 1000); tok text := null; s public.lc166_subs; nm text := coalesce(p ->> 'username', ''); st text := coalesce(p ->> 'site', '');
  own boolean := false; z text := left(coalesce(nullif(p ->> 'tz', ''), 'Europe/Brussels'), 60);
begin
  if coalesce(p_device, '') !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  if not public._lc166_host_ok(e) or coalesce(p ->> 'p256dh', '') !~ '^[A-Za-z0-9_-]{80,100}$' or coalesce(p ->> 'auth', '') !~ '^[A-Za-z0-9_-]{16,40}$' then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if nm !~ '^[A-Za-z0-9_-]{2,40}$' or st not in ('chesscom', 'lichess') then nm := ''; st := ''; end if;
  if not exists (select 1 from pg_timezone_names where name = z) then z := 'Europe/Brussels'; end if;
  if coalesce(p_token, '') ~ '^[A-Za-z0-9_-]{8,24}$' and exists (select 1 from public.lc126_invites where token = p_token) then tok := p_token; end if;
  if auth.uid() is not null then own := coalesce(public.is_admin(), false); end if;
  if not exists (select 1 from public.lc166_subs where endpoint = e) then
    if (select count(*) from public.lc166_subs where device = p_device) >= 4 then delete from public.lc166_subs where id = (select id from public.lc166_subs where device = p_device order by updated_at limit 1); end if;
    if (select count(*) from public.lc166_subs where created_at > now() - interval '1 hour') >= 400 then return jsonb_build_object('ok', false, 'error', 'rate'); end if;
  end if;
  insert into public.lc166_subs as k (endpoint, p256dh, auth, device, uid, token, owner, site, username, games, messages, tz)
  values (e, p ->> 'p256dh', p ->> 'auth', p_device, auth.uid(), tok, own, st, nm, coalesce((p ->> 'games')::boolean, true), coalesce((p ->> 'messages')::boolean, true), z)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, device = excluded.device, uid = coalesce(excluded.uid, k.uid), token = coalesce(excluded.token, k.token),
    owner = case when excluded.uid is null then k.owner else excluded.owner end, tz = excluded.tz, fails = 0, updated_at = now(),
    -- another name: start counting from now, never announce the games of the past
    last_game_at = case when lower(excluded.username) is distinct from lower(k.username) or excluded.site is distinct from k.site then now() else k.last_game_at end,
    next_at = case when lower(excluded.username) is distinct from lower(k.username) then now() else k.next_at end,
    site = case when excluded.username = '' then k.site else excluded.site end, username = case when excluded.username = '' then k.username else excluded.username end,
    games = coalesce((p ->> 'games')::boolean, k.games), messages = coalesce((p ->> 'messages')::boolean, k.messages)
  returning * into s;
  return public._lc166_view(s);
exception when invalid_text_representation then return jsonb_build_object('ok', false, 'error', 'bad_input');
end $$;

create or replace function public.lc166_off(p_device text, p_endpoint text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  delete from public.lc166_subs where device = coalesce(p_device, '') and endpoint = coalesce(p_endpoint, '');
  return jsonb_build_object('ok', true, 'on', false);
end $$;

-- the messages a device has not heard about yet: the newest one per device, never while the person is typing in that chat
create or replace function public._lc166_msgs(p_limit int) returns table (id bigint, endpoint text, p256dh text, auth text, tz text, owner boolean, at timestamptz, body text, who text, member boolean)
language sql stable security definer set search_path = public as $$
  select s.id, s.endpoint, s.p256dh, s.auth, s.tz, s.owner, m.at, m.body, m.who, m.member
  from public.lc166_subs s cross join lateral (
    select x.* from (
      -- a player: his guest DM
      select g.created_at as at, g.body, ''::text as who, false as member from public.lc129_guest g
        where not s.owner and s.uid is null and g.token = s.token and g.from_owner and g.status = 'sent' and g.kind <> 'import' and g.created_at > s.last_msg_at
          and not exists (select 1 from public.lc129_guest y where y.token = s.token and not y.from_owner and y.created_at > now() - interval '3 minutes')
      union all
      -- a member: the coach chat, only what he has not opened yet
      select c.created_at, c.body, '', true from public.lc72_msgs c join public.lc72_threads t on t.user_id = c.user_id and t.member_unread > 0
        where not s.owner and s.uid is not null and c.user_id = s.uid and c.from_owner and c.kind <> 'import' and c.created_at > s.last_msg_at
          and not exists (select 1 from public.lc72_msgs y where y.user_id = s.uid and not y.from_owner and y.created_at > now() - interval '3 minutes')
      union all
      -- Kyenzo: what players and members write to him
      select g.created_at, g.body, coalesce(nullif(i.name, ''), nullif(i.username, ''), 'A player'), false from public.lc129_guest g left join public.lc126_invites i on i.token = g.token
        where s.owner and not g.from_owner and g.kind = 'chat' and g.status = 'sent' and g.created_at > s.last_msg_at
      union all
      select c.created_at, c.body, coalesce(nullif(t.name, ''), 'A member'), true from public.lc72_msgs c left join public.lc72_threads t on t.user_id = c.user_id
        where s.owner and not c.from_owner and c.kind = 'chat' and c.created_at > s.last_msg_at
    ) x where x.at < now() - interval '20 seconds' order by x.at desc limit 1) m
  where s.messages order by m.at limit greatest(1, least(coalesce(p_limit, 50), 200)) $$;

create or replace function public._lc166_due(p_limit int) returns setof public.lc166_subs language sql stable security definer set search_path = public as $$
  select * from public.lc166_subs where games and not owner and username <> '' and site <> '' and next_at <= now() order by next_at limit greatest(1, least(coalesce(p_limit, 80), 200)) $$;

-- owner: how many devices, what went out in the last 7 days
create or replace function public.lc166_admin() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true, 'ready', exists (select 1 from public.lc166_keys), 'devices', (select count(*) from public.lc166_subs), 'mine', (select count(*) from public.lc166_subs where owner),
    'games_on', (select count(*) from public.lc166_subs where games and username <> ''),
    'sent', coalesce((select jsonb_object_agg(kind, n) from (select kind, count(*) as n from public.lc166_log where at > now() - interval '7 days' and status between 200 and 299 group by kind) q), '{}'::jsonb));
end $$;

-- a removed account takes its devices along
create or replace function public._lc166_gone() returns trigger language plpgsql security definer set search_path = public as $$ begin delete from public.lc166_subs where uid = old.id; return old; end $$;
do $t$ begin
  if to_regclass('auth.users') is not null then
    drop trigger if exists lc166_user_gone on auth.users; create trigger lc166_user_gone after delete on auth.users for each row execute function public._lc166_gone();
  end if;
exception when others then raise notice 'lc166 trigger: %', sqlerrm; end $t$;

revoke all on function public._lc166_host_ok(text), public._lc166_view(public.lc166_subs), public._lc166_msgs(int), public._lc166_due(int), public._lc166_gone() from public, anon, authenticated;
revoke all on function public.lc166_admin() from public, anon;
grant execute on function public.lc166_admin() to authenticated;
grant execute on function public.lc166_pub(), public.lc166_sub(text, text, jsonb), public.lc166_off(text, text) to anon, authenticated;

do $v$ begin
  if not exists (select 1 from vault.secrets where name = 'lc166_cron_key') then perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'lc166_cron_key'); end if;
exception when others then raise notice 'vault: %', sqlerrm; end $v$;
do $c$ begin
  perform cron.unschedule(jobid) from cron.job where jobname in ('lc166-push', 'lc166-clean');
  perform cron.schedule('lc166-push', '*/5 * * * *', $j$select net.http_post(url := 'https://wllljllajadiwjdsageu.supabase.co/functions/v1/push/cron', headers := jsonb_build_object('Content-Type', 'application/json', 'x-lc166-key', (select decrypted_secret from vault.decrypted_secrets where name = 'lc166_cron_key')), body := '{}'::jsonb, timeout_milliseconds := 60000)$j$);
  perform cron.schedule('lc166-clean', '41 3 * * *', $j$delete from public.lc166_log where at < now() - interval '30 days'$j$);
exception when others then raise notice 'cron: %', sqlerrm; end $c$;
