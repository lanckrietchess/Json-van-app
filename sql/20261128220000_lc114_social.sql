-- LC114 (build 9.85.0): Kyenzo's own Instagram (professional account) and TikTok in the app. Idempotent.
-- The tokens never reach a browser: the `social` Edge Function does the OAuth (Connect buttons on #my-socials), keeps the tokens in
-- public.social_tokens (no grants, row level security, read only by the function with the database URL), refreshes them, syncs the
-- posts and their views, publishes the queue and runs the winner rules. Every 15 minutes pg_cron calls the function's /cron route with a
-- key from the vault (secret social_cron_key; the function reads the same vault secret, or SOCIAL_CRON_KEY when set). Ran live on 28 Nov 2026. The app (#my-socials) reads and changes everything through the owner
-- RPCs below (public._lc72_admin()).

create table if not exists public.social_tokens (
  platform            text primary key check (platform in ('instagram', 'tiktok')),
  access_token        text not null,
  refresh_token       text,
  expires_at          timestamptz,
  refresh_expires_at  timestamptz,
  account_id          text,
  username            text,
  scopes              text,
  connected_at        timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  last_error          text
);
alter table public.social_tokens enable row level security;
revoke all on public.social_tokens from anon, authenticated;

create table if not exists public.social_posts (
  platform    text not null check (platform in ('instagram', 'tiktok')),
  post_id     text not null,
  caption     text not null default '',
  permalink   text not null default '',
  media_type  text not null default '',
  thumb       text not null default '',
  posted_at   timestamptz,
  views       bigint not null default 0,
  likes       bigint not null default 0,
  comments    bigint not null default 0,
  shares      bigint not null default 0,
  saves       bigint not null default 0,
  reach       bigint not null default 0,
  content_id  text,                 -- the Creator Studio library clip this post is (set by the owner or by the queue)
  synced_at   timestamptz not null default now(),
  primary key (platform, post_id)
);
alter table public.social_posts enable row level security;
revoke all on public.social_posts from anon, authenticated;

create table if not exists public.social_queue (
  id            uuid primary key default gen_random_uuid(),
  platform      text not null check (platform in ('instagram', 'tiktok')),
  content_id    text,
  video_url     text,
  caption       text not null default '' check (char_length(caption) <= 2200),
  scheduled_at  timestamptz not null default now(),
  batch         text not null default '' check (char_length(batch) <= 40),
  status        text not null default 'scheduled' check (status in ('scheduled', 'processing', 'posted', 'draft_sent', 'failed', 'cancelled')),
  container_id  text,
  post_id       text,
  tries         integer not null default 0,
  result        jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (content_id is not null or video_url ~ '^https://')
);
alter table public.social_queue enable row level security;
revoke all on public.social_queue from anon, authenticated;

create table if not exists public.social_rules (
  id            uuid primary key default gen_random_uuid(),
  name          text not null default '' check (char_length(name) <= 80),
  source        text not null default 'tiktok' check (source in ('instagram', 'tiktok')),
  source_day    date not null,               -- the posts of that day (Europe/Brussels) compete
  evaluate_at   timestamptz not null,
  target        text not null default 'instagram' check (target in ('instagram', 'tiktok')),
  mode          text not null default 'semi' check (mode in ('semi', 'auto')),
  status        text not null default 'waiting' check (status in ('waiting', 'needs_approval', 'queued', 'no_winner', 'cancelled')),
  winner        jsonb,
  queue_id      uuid,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
alter table public.social_rules enable row level security;
revoke all on public.social_rules from anon, authenticated;

-- pure: the winner of a day = the most views, then likes, then the first posted
create or replace function public._lc114_winner(p_source text, p_day date) returns public.social_posts
language sql stable security definer set search_path = public as $$
  select * from public.social_posts
   where platform = p_source and posted_at is not null and (posted_at at time zone 'Europe/Brussels')::date = p_day
   order by views desc, likes desc, posted_at asc limit 1
$$;
revoke all on function public._lc114_winner(text, date) from public, anon, authenticated;

-- owner: everything the #social page shows (never a token)
create or replace function public.social_state() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public._lc72_admin() then return jsonb_build_object('ok', false, 'error', 'owner_only'); end if;
  return jsonb_build_object('ok', true,
    'accounts', (select coalesce(jsonb_agg(jsonb_build_object('platform', platform, 'username', username, 'expires_at', expires_at, 'refresh_expires_at', refresh_expires_at,
                   'connected_at', connected_at, 'updated_at', updated_at, 'error', last_error, 'scopes', scopes)), '[]'::jsonb) from public.social_tokens),
    'posts', (select coalesce(jsonb_agg(to_jsonb(p) order by p.posted_at desc nulls last), '[]'::jsonb) from (select * from public.social_posts order by posted_at desc nulls last limit 80) p),
    'queue', (select coalesce(jsonb_agg(to_jsonb(q) - 'container_id' order by q.scheduled_at desc), '[]'::jsonb) from (select * from public.social_queue order by scheduled_at desc limit 60) q),
    'rules', (select coalesce(jsonb_agg(to_jsonb(r) order by r.evaluate_at desc), '[]'::jsonb) from (select * from public.social_rules order by evaluate_at desc limit 30) r),
    'library', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'title', c.title, 'fmt', c.fmt, 'variant', c.variant, 'bytes', c.bytes, 'created', c.created) order by c.created desc), '[]'::jsonb)
                  from (select * from arena.lc35_content where coalesce(path, '') <> '' and (mime like 'video/%' or path ~* '\.(mp4|mov|webm)$') order by created desc limit 60) c));
exception when undefined_table then
  return jsonb_build_object('ok', true, 'accounts', '[]'::jsonb, 'posts', '[]'::jsonb, 'queue', '[]'::jsonb, 'rules', '[]'::jsonb, 'library', '[]'::jsonb);
end $$;
grant execute on function public.social_state() to authenticated;

create or replace function public.social_queue_add(p_platform text, p_content text, p_url text, p_caption text, p_at timestamptz, p_batch text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public._lc72_admin() then return jsonb_build_object('ok', false, 'error', 'owner_only'); end if;
  if p_platform not in ('instagram', 'tiktok') then return jsonb_build_object('ok', false, 'error', 'platform'); end if;
  if coalesce(p_content, '') = '' and coalesce(p_url, '') !~ '^https://' then return jsonb_build_object('ok', false, 'error', 'no_video'); end if;
  insert into public.social_queue (platform, content_id, video_url, caption, scheduled_at, batch)
  values (p_platform, nullif(p_content, ''), nullif(p_url, ''), left(coalesce(p_caption, ''), 2200), coalesce(p_at, now()), left(coalesce(p_batch, ''), 40))
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;
grant execute on function public.social_queue_add(text, text, text, text, timestamptz, text) to authenticated;

create or replace function public.social_queue_cancel(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public._lc72_admin() then return jsonb_build_object('ok', false, 'error', 'owner_only'); end if;
  update public.social_queue set status = 'cancelled', updated_at = now() where id = p_id and status in ('scheduled', 'failed');
  return jsonb_build_object('ok', found);
end $$;
grant execute on function public.social_queue_cancel(uuid) to authenticated;

create or replace function public.social_rule_add(p_name text, p_source text, p_day date, p_at timestamptz, p_target text, p_mode text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public._lc72_admin() then return jsonb_build_object('ok', false, 'error', 'owner_only'); end if;
  if p_source not in ('instagram', 'tiktok') or p_target not in ('instagram', 'tiktok') or p_source = p_target then return jsonb_build_object('ok', false, 'error', 'platforms'); end if;
  insert into public.social_rules (name, source, source_day, evaluate_at, target, mode)
  values (left(coalesce(p_name, ''), 80), p_source, p_day, coalesce(p_at, now()), p_target, case when p_mode = 'auto' then 'auto' else 'semi' end)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;
grant execute on function public.social_rule_add(text, text, date, timestamptz, text, text) to authenticated;

create or replace function public.social_rule_cancel(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public._lc72_admin() then return jsonb_build_object('ok', false, 'error', 'owner_only'); end if;
  update public.social_rules set status = 'cancelled', updated_at = now() where id = p_id and status in ('waiting', 'needs_approval', 'no_winner');
  return jsonb_build_object('ok', found);
end $$;
grant execute on function public.social_rule_cancel(uuid) to authenticated;

-- the owner says which library clip a post is (so a winner can be posted elsewhere)
create or replace function public.social_link_post(p_platform text, p_post text, p_content text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public._lc72_admin() then return jsonb_build_object('ok', false, 'error', 'owner_only'); end if;
  update public.social_posts set content_id = nullif(p_content, '') where platform = p_platform and post_id = p_post;
  return jsonb_build_object('ok', found);
end $$;
grant execute on function public.social_link_post(text, text, text) to authenticated;

-- a rule's decision (the function calls this; semi = waits for the owner, auto = queues the post at once)
create or replace function public._lc114_decide(p_rule uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.social_rules; w public.social_posts; q uuid; src text;
begin
  select * into r from public.social_rules where id = p_rule for update;
  if not found or r.status <> 'waiting' then return jsonb_build_object('ok', false, 'error', 'not_waiting'); end if;
  w := public._lc114_winner(r.source, r.source_day);
  if w.post_id is null then
    update public.social_rules set status = 'no_winner', updated_at = now() where id = r.id;
    return jsonb_build_object('ok', true, 'winner', null);
  end if;
  update public.social_rules set winner = jsonb_build_object('post_id', w.post_id, 'views', w.views, 'likes', w.likes, 'caption', w.caption, 'permalink', w.permalink, 'content_id', w.content_id), updated_at = now() where id = r.id;
  if r.mode = 'auto' and w.content_id is not null then
    insert into public.social_queue (platform, content_id, caption, scheduled_at, batch) values (r.target, w.content_id, left(w.caption, 2200), now(), 'winner ' || r.source_day) returning id into q;
    update public.social_rules set status = 'queued', queue_id = q, updated_at = now() where id = r.id;
  else
    update public.social_rules set status = 'needs_approval', updated_at = now() where id = r.id;
  end if;
  return jsonb_build_object('ok', true, 'winner', w.post_id, 'queued', q);
end $$;
revoke all on function public._lc114_decide(uuid) from public, anon, authenticated;

-- owner: post the winner of a rule (semi mode), optionally with another clip or caption
create or replace function public.social_rule_approve(p_id uuid, p_content text, p_caption text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.social_rules; q uuid; v_content text;
begin
  if not public._lc72_admin() then return jsonb_build_object('ok', false, 'error', 'owner_only'); end if;
  select * into r from public.social_rules where id = p_id for update;
  if not found or r.status not in ('needs_approval', 'no_winner') then return jsonb_build_object('ok', false, 'error', 'not_open'); end if;
  v_content := coalesce(nullif(p_content, ''), r.winner ->> 'content_id');
  if v_content is null then return jsonb_build_object('ok', false, 'error', 'pick_a_clip'); end if;
  insert into public.social_queue (platform, content_id, caption, scheduled_at, batch)
  values (r.target, v_content, left(coalesce(nullif(p_caption, ''), r.winner ->> 'caption', ''), 2200), now(), 'winner ' || r.source_day) returning id into q;
  update public.social_rules set status = 'queued', queue_id = q, updated_at = now() where id = r.id;
  return jsonb_build_object('ok', true, 'queue_id', q);
end $$;
grant execute on function public.social_rule_approve(uuid, text, text) to authenticated;

-- the cron key in the vault, and the job (every 15 minutes)
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'social_cron_key') then
    perform vault.create_secret(encode(gen_random_bytes(24), 'hex'), 'social_cron_key', 'LC114: the key pg_cron sends to the social function');
  end if;
end $$;
select cron.unschedule(jobid) from cron.job where jobname = 'lc114-social';
select cron.schedule('lc114-social', '*/15 * * * *', $cron$
  select net.http_post(
    url := 'https://wllljllajadiwjdsageu.supabase.co/functions/v1/social/cron',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-social-key', (select decrypted_secret from vault.decrypted_secrets where name = 'social_cron_key')),
    body := '{}'::jsonb, timeout_milliseconds := 60000)
$cron$);
