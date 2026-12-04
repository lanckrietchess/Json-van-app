-- Release 2 of the 2 Dec 2026 fixes (build 9.87.0). Idempotent.
-- LC117: the member's language (English / Türkçe) on the account, so it follows them to another device.
-- LC121: Instagram / TikTok readiness: the raw webhook / deauthorize / data-deletion events and the members' own linked accounts
--        (only who they are on the platform, never a token). Both tables: row level security on, no policies, no grants: only the
--        `social` Edge Function (database URL) and the security definer functions below touch them.

-- ---------- LC117: language ----------
create table if not exists public.lc117_prefs (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  lang        text not null default 'en' check (lang in ('en', 'tr')),
  updated_at  timestamptz not null default now()
);
alter table public.lc117_prefs enable row level security;
revoke all on public.lc117_prefs from anon, authenticated;

create or replace function public.lc117_lang_set(p_lang text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  if p_lang is null or p_lang not in ('en', 'tr') then return jsonb_build_object('ok', false, 'error', 'lang'); end if;
  insert into public.lc117_prefs (user_id, lang, updated_at) values (uid, p_lang, now())
    on conflict (user_id) do update set lang = excluded.lang, updated_at = now();
  return jsonb_build_object('ok', true, 'lang', p_lang);
end $$;
revoke all on function public.lc117_lang_set(text) from public, anon;
grant execute on function public.lc117_lang_set(text) to authenticated;

create or replace function public.lc117_lang_get() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); r record;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  select lang, updated_at into r from public.lc117_prefs where user_id = uid;
  if not found then return jsonb_build_object('ok', true, 'lang', null); end if;
  return jsonb_build_object('ok', true, 'lang', r.lang, 'at', r.updated_at);
end $$;
revoke all on function public.lc117_lang_get() from public, anon;
grant execute on function public.lc117_lang_get() to authenticated;

-- ---------- LC121: social webhooks and member links ----------
create table if not exists public.social_webhook_events (
  id           bigserial primary key,
  platform     text not null check (platform in ('instagram', 'tiktok')),
  kind         text not null default '' check (char_length(kind) <= 60),
  payload      jsonb not null default '{}'::jsonb,
  sig_ok       boolean not null default false,
  received_at  timestamptz not null default now(),
  handled_at   timestamptz
);
create index if not exists social_webhook_events_recent on public.social_webhook_events (received_at desc);
alter table public.social_webhook_events enable row level security;
revoke all on public.social_webhook_events from anon, authenticated;
revoke all on sequence public.social_webhook_events_id_seq from anon, authenticated;

create table if not exists public.social_member_links (
  user_id       uuid not null references auth.users (id) on delete cascade,
  platform      text not null check (platform in ('instagram', 'tiktok')),
  external_id   text not null default '' check (char_length(external_id) <= 120),
  username      text not null default '' check (char_length(username) <= 120),
  connected_at  timestamptz not null default now(),
  primary key (user_id, platform)
);
alter table public.social_member_links enable row level security;
revoke all on public.social_member_links from anon, authenticated;

-- the owner: the newest events (the app has no page for them yet; read with select public.lc121_social_events(50);)
create or replace function public.lc121_social_events(p_limit int default 50) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true, 'events', coalesce((select jsonb_agg(to_jsonb(e) order by e.received_at desc)
    from (select id, platform, kind, payload, sig_ok, received_at, handled_at from public.social_webhook_events
          order by received_at desc limit greatest(1, least(coalesce(p_limit, 50), 500))) e), '[]'::jsonb),
    'members_linked', (select count(*) from public.social_member_links));
end $$;
revoke all on function public.lc121_social_events(int) from public, anon;
grant execute on function public.lc121_social_events(int) to authenticated;

-- events older than 90 days go (keeps the table small); runs with the LC114 cron when pg_cron exists
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'lc121-social-events-cleanup';
    perform cron.schedule('lc121-social-events-cleanup', '17 4 * * *', $c$delete from public.social_webhook_events where received_at < now() - interval '90 days'$c$);
  end if;
end $$;
