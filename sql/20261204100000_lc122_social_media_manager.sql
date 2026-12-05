-- LC122 (build 9.88.0): the Social Media Manager (Business menu > Social Media Manager, #smm). Idempotent.
-- An in-house ManyChat-style DM pipeline for Kyenzo and future B2B partners: every partner is a WORKSPACE with its own connected
-- accounts, automations, DM stages + timers, leads, drafts, A/B tests, goals and activity log. Nothing is shared between workspaces.
--
-- Security model (same as the rest of the Hub): every table has row level security ON and NO grants to anon / authenticated.
-- The app only calls the security definer functions below; each one checks the caller's role in that workspace (_smm_can).
-- The Instagram / TikTok tokens (smm_tokens) and the AI key (Supabase Vault, vault.secrets) are never returned to the browser:
-- only the `social` Edge Function (database URL) reads them. The _smm_* helpers are for that function only (no grants).
--
-- Platform limits written into the design (the APIs decide, not us):
--   * Instagram gives webhooks for comments and DMs (and our own sent DMs as "echoes"), not for new followers or likes:
--     follow / like leads come in by import, by hand, or through the capture endpoint (another tool calling us).
--   * A DM by the API only goes to someone who messaged in the last 24 hours, or as ONE private reply to their comment (7 days).
--     Everything else is a draft the user copies and sends in the Instagram app ("Copy & open").
--   * TikTok has no DM API for this kind of app: TikTok leads are tracked by hand / import.

create extension if not exists pgcrypto;

-- ---------------- workspaces and who may use them ----------------
create table if not exists public.smm_workspaces (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 80),
  kind        text not null default 'partner' check (kind in ('owner', 'partner')),
  created_by  uuid references auth.users (id) on delete set null,
  settings    jsonb not null default '{}'::jsonb,
  capture_key text not null default encode(gen_random_bytes(18), 'hex'),
  created_at  timestamptz not null default now()
);
create table if not exists public.smm_members (
  workspace_id uuid not null references public.smm_workspaces (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  role         text not null default 'owner' check (role in ('owner', 'editor', 'viewer')),
  primary key (workspace_id, user_id)
);

-- ---------------- connected accounts, synced data, tokens, AI key ----------------
create table if not exists public.smm_accounts (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.smm_workspaces (id) on delete cascade,
  platform      text not null check (platform in ('instagram', 'tiktok', 'youtube', 'facebook', 'other')),
  external_id   text not null default '',
  username      text not null default '',
  status        text not null default 'pending' check (status in ('connected', 'pending', 'error', 'disconnected', 'manual')),
  scopes        text not null default '',
  stats         jsonb not null default '{}'::jsonb,
  last_sync_at  timestamptz,
  last_error    text,
  connected_at  timestamptz,
  updated_at    timestamptz not null default now(),
  unique (workspace_id, platform)
);
create unique index if not exists smm_accounts_ext on public.smm_accounts (platform, external_id) where external_id <> '';
create table if not exists public.smm_tokens (
  account_id    uuid primary key references public.smm_accounts (id) on delete cascade,
  access_token  text not null,
  expires_at    timestamptz,
  updated_at    timestamptz not null default now()
);
create table if not exists public.smm_posts (
  workspace_id uuid not null references public.smm_workspaces (id) on delete cascade,
  platform     text not null,
  post_id      text not null,
  caption      text not null default '',
  permalink    text not null default '',
  posted_at    timestamptz,
  likes        int, comments int, views int,
  synced_at    timestamptz not null default now(),
  primary key (workspace_id, platform, post_id)
);
create table if not exists public.smm_ai (
  workspace_id uuid primary key references public.smm_workspaces (id) on delete cascade,
  provider     text not null check (provider in ('anthropic', 'openai', 'gemini')),
  model        text not null default '',
  key_hint     text not null default '',
  secret_id    uuid,
  validated_at timestamptz,
  last_error   text,
  updated_at   timestamptz not null default now()
);

-- ---------------- the DM pipeline ----------------
create table if not exists public.smm_stages (
  workspace_id    uuid not null references public.smm_workspaces (id) on delete cascade,
  n               int not null check (n between 1 and 6),
  name            text not null,
  timer_minutes   int not null default 0 check (timer_minutes between 0 and 43200),
  script          text not null default '',
  followup        text not null default '',
  primary key (workspace_id, n)
);
create table if not exists public.smm_automations (
  workspace_id uuid not null references public.smm_workspaces (id) on delete cascade,
  kind         text not null check (kind in ('comment_reply', 'dm_opener', 'follow_draft', 'like_draft', 'intent_tag', 'stall_followup')),
  enabled      boolean not null default false,
  live         boolean not null default false,
  config       jsonb not null default '{}'::jsonb,
  updated_at   timestamptz not null default now(),
  primary key (workspace_id, kind)
);
create table if not exists public.smm_leads (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid not null references public.smm_workspaces (id) on delete cascade,
  platform       text not null default 'instagram',
  handle         text not null default '',
  ext_user_id    text not null default '',
  display_name   text not null default '',
  source         text not null default 'manual' check (source in ('inbound_dm', 'comment_keyword', 'follow_draft', 'like_draft', 'manual', 'import', 'capture')),
  source_ref     text not null default '',
  source_topic   text not null default '',
  intents        text[] not null default '{}',
  tags           text[] not null default '{}',
  stage          int not null default 0 check (stage between 0 and 6),
  max_stage      int not null default 0,
  stage_at       timestamptz,
  outcome        text check (outcome in ('won', 'stalled', 'lost')),
  won_at         timestamptz,
  pinned         boolean not null default false,
  pinned_reason  text not null default '',
  timer_for      timestamptz,
  followups      int not null default 0,
  abtest_id      uuid,
  variant        text check (variant in ('A', 'B')),
  stage_variants jsonb not null default '{}'::jsonb,
  opener_at      timestamptz,
  first_reply_at timestamptz,
  last_in_at     timestamptz,
  last_out_at    timestamptz,
  replies        int not null default 0,
  notes          text not null default '',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create unique index if not exists smm_leads_who on public.smm_leads (workspace_id, platform, (case when ext_user_id <> '' then ext_user_id else lower(handle) end));
create index if not exists smm_leads_ws on public.smm_leads (workspace_id, updated_at desc);
create table if not exists public.smm_messages (
  id           bigserial primary key,
  workspace_id uuid not null references public.smm_workspaces (id) on delete cascade,
  lead_id      uuid not null references public.smm_leads (id) on delete cascade,
  dir          text not null check (dir in ('in', 'out')),
  body         text not null default '',
  ext_id       text,
  automated    boolean not null default false,
  stage        int,
  variant      text,
  at           timestamptz not null default now()
);
create unique index if not exists smm_messages_ext on public.smm_messages (workspace_id, ext_id) where ext_id is not null;
create index if not exists smm_messages_lead on public.smm_messages (lead_id, at);
create table if not exists public.smm_stage_hist (
  id bigserial primary key, workspace_id uuid not null references public.smm_workspaces (id) on delete cascade,
  lead_id uuid not null references public.smm_leads (id) on delete cascade, from_stage int, to_stage int, outcome text, at timestamptz not null default now()
);
create table if not exists public.smm_drafts (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.smm_workspaces (id) on delete cascade,
  lead_id      uuid references public.smm_leads (id) on delete cascade,
  kind         text not null check (kind in ('opener', 'follow_up', 'reply', 'lead_card')),
  body         text not null default '',
  status       text not null default 'pending' check (status in ('pending', 'sent', 'discarded')),
  reason       text not null default '',
  stage        int,
  abtest_id    uuid,
  variant      text,
  created_at   timestamptz not null default now(),
  done_at      timestamptz
);
create index if not exists smm_drafts_ws on public.smm_drafts (workspace_id, status, created_at desc);
create table if not exists public.smm_abtests (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.smm_workspaces (id) on delete cascade,
  name         text not null default '',
  target       text not null check (target in ('opener', 'stage', 'followup')),
  stage        int,
  a_text       text not null,
  b_text       text not null,
  split        numeric not null default 0.5 check (split > 0 and split < 1),
  status       text not null default 'running' check (status in ('running', 'paused', 'done')),
  winner       text check (winner in ('A', 'B')),
  created_at   timestamptz not null default now(),
  ended_at     timestamptz
);
create table if not exists public.smm_events (
  id bigserial primary key, workspace_id uuid not null references public.smm_workspaces (id) on delete cascade,
  platform text not null, kind text not null, dedup text not null, payload jsonb not null default '{}'::jsonb, at timestamptz not null default now(),
  unique (workspace_id, dedup)
);
create table if not exists public.smm_log (
  id bigserial primary key, workspace_id uuid not null references public.smm_workspaces (id) on delete cascade,
  at timestamptz not null default now(),
  kind text not null check (kind in ('trigger', 'stage', 'pin', 'draft', 'sent', 'would_send', 'skipped_dup', 'skipped_cap', 'skipped_window', 'skipped_guard', 'tag', 'sync', 'ai', 'error', 'setting')),
  lead_id uuid, detail text not null default '', meta jsonb not null default '{}'::jsonb
);
create index if not exists smm_log_ws on public.smm_log (workspace_id, at desc);
create table if not exists public.smm_goals (
  workspace_id uuid not null references public.smm_workspaces (id) on delete cascade,
  period text not null check (period in ('week', 'month')),
  metric text not null check (metric in ('leads', 'openers', 'reply_rate', 'qualified', 'roadmaps', 'won', 'followups_sent')),
  target numeric not null check (target >= 0),
  primary key (workspace_id, period, metric)
);

do $$ declare t text; begin
  foreach t in array array['smm_workspaces','smm_members','smm_accounts','smm_tokens','smm_posts','smm_ai','smm_stages','smm_automations','smm_leads','smm_messages','smm_stage_hist','smm_drafts','smm_abtests','smm_events','smm_log','smm_goals'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
revoke all on sequence public.smm_messages_id_seq, public.smm_stage_hist_id_seq, public.smm_events_id_seq, public.smm_log_id_seq from anon, authenticated;

-- ---------------- defaults ----------------
create or replace function public._smm_defaults(p_ws uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.smm_stages (workspace_id, n, name, timer_minutes, script, followup) values
    (p_ws, 1, 'Opener sent', 1440, 'Hey {first_name}! Saw your message. Quick one so I can help properly: what is your rating right now, and on which site?', 'Hey {first_name}, just checking you saw my message: what is your rating right now?'),
    (p_ws, 2, 'Current Elo / state asked', 1440, 'Nice. And where do you want to be in 3 months? What do you think is holding you back most?', 'Still keen to work out what is holding your rating back? One line is enough.'),
    (p_ws, 3, 'Goal / gap identified', 2880, 'That gap is exactly what my system fixes. Want the roadmap I use for players at your rating?', 'Want me to send the roadmap for your rating? It is the exact plan I used.'),
    (p_ws, 4, 'Roadmap shared', 2880, 'Here is your roadmap: {roadmap_link}. Watch it and tell me which step hits home.', 'Did you get a chance to watch the roadmap? Which step hit home?'),
    (p_ws, 5, 'Offer / next step sent', 2880, 'If you want me in your corner every day, this is the plan: {offer_link}', 'Any questions about the plan? Happy to help you pick the right one.'),
    (p_ws, 6, 'Won / booked or stalled', 0, '', '')
  on conflict do nothing;
  insert into public.smm_automations (workspace_id, kind, enabled, live, config) values
    (p_ws, 'comment_reply', false, false, jsonb_build_object('keywords', jsonb_build_array('roadmap', 'review', 'RM'), 'any_comment', false, 'public_reply', true,
        'public_templates', jsonb_build_array('Check your DMs {first_name}!', 'Sent it to your DMs!'), 'dm_template', 'Hey {first_name}! Here is what you asked for: {roadmap_link} What is your rating right now?',
        'ai_phrasing', false, 'cooldown_hours', 72, 'daily_cap', 60)),
    (p_ws, 'dm_opener', false, false, jsonb_build_object('template', 'Hey {first_name}, thanks for reaching out! I am Kyenzo. Quick question so I can help properly: what is your rating right now?', 'only_new_threads', true, 'ai_phrasing', false, 'cooldown_hours', 720, 'daily_cap', 80)),
    (p_ws, 'follow_draft', true, false, jsonb_build_object('template', 'Hey {first_name}, thanks for the follow! Are you working on your chess right now? What is your rating?')),
    (p_ws, 'like_draft', true, false, jsonb_build_object('template', 'Hey {first_name}, saw you liked my post on {topic}. Want the full roadmap for your rating?')),
    (p_ws, 'intent_tag', true, true, jsonb_build_object('rules', jsonb_build_object('roadmap', jsonb_build_array('roadmap', 'plan', 'rm'), 'coaching', jsonb_build_array('coach', 'coaching', 'lesson', 'train me'), 'book', jsonb_build_array('book', 'ebook', 'blueprint'), 'b2b', jsonb_build_array('club', 'school', 'partner', 'collab', 'sponsor'), 'price', jsonb_build_array('price', 'cost', 'how much', 'expensive')))),
    (p_ws, 'stall_followup', true, false, jsonb_build_object('max_followups', 2))
  on conflict do nothing;
end $$;
revoke all on function public._smm_defaults(uuid) from public, anon, authenticated;

-- ---------------- who may do what ----------------
create or replace function public._smm_role(p_ws uuid) returns text language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then null
              when exists (select 1 from public.admin_users a where a.user_id = auth.uid()) then 'owner'
              else (select m.role from public.smm_members m where m.workspace_id = p_ws and m.user_id = auth.uid()) end
$$;
create or replace function public._smm_can(p_ws uuid, p_need text default 'viewer') returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(array_position(array['viewer', 'editor', 'owner'], public._smm_role(p_ws)), 0) >= array_position(array['viewer', 'editor', 'owner'], p_need)
$$;
revoke all on function public._smm_role(uuid), public._smm_can(uuid, text) from public, anon, authenticated;

create or replace function public._smm_log(p_ws uuid, p_kind text, p_lead uuid, p_detail text, p_meta jsonb default '{}'::jsonb) returns void language sql security definer set search_path = public as $$
  insert into public.smm_log (workspace_id, kind, lead_id, detail, meta) values (p_ws, p_kind, p_lead, left(coalesce(p_detail, ''), 500), coalesce(p_meta, '{}'::jsonb))
$$;
revoke all on function public._smm_log(uuid, text, uuid, text, jsonb) from public, anon, authenticated;

-- the business accounts that may open a workspace (owner = admin, partners = lc7_members.account_type 'business')
create or replace function public._smm_is_business() returns boolean language plpgsql stable security definer set search_path = public as $$
declare e text;
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from public.admin_users where user_id = auth.uid()) then return true; end if;
  begin e := public._lc26_email(); exception when others then e := null; end;
  if e is null then return false; end if;
  return exists (select 1 from public.lc7_members m where lower(m.email) = lower(e) and m.account_type = 'business' and not coalesce(m.banned, false));
exception when undefined_table then return false;
end $$;
revoke all on function public._smm_is_business() from public, anon, authenticated;

create or replace function public.smm_bootstrap() returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); adm boolean; ws uuid;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  adm := exists (select 1 from public.admin_users where user_id = uid);
  if adm and not exists (select 1 from public.smm_workspaces where kind = 'owner') then
    insert into public.smm_workspaces (name, kind, created_by, settings) values ('Lanckriet Chess', 'owner', uid,
      jsonb_build_object('roadmap_link', 'https://lanckrietchesstrainerhub.vercel.app/app.html#roadmap', 'offer_link', 'https://lanckrietchesstrainerhub.vercel.app/buy/pro')) returning id into ws;
    insert into public.smm_members values (ws, uid, 'owner') on conflict do nothing;
    perform public._smm_defaults(ws);
  elsif not adm and public._smm_is_business() and not exists (select 1 from public.smm_members where user_id = uid) then
    insert into public.smm_workspaces (name, kind, created_by) values ('My workspace', 'partner', uid) returning id into ws;
    insert into public.smm_members values (ws, uid, 'owner');
    perform public._smm_defaults(ws);
  end if;
  return jsonb_build_object('ok', true, 'admin', adm, 'business', public._smm_is_business(),
    'workspaces', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'name', w.name, 'kind', w.kind, 'role', public._smm_role(w.id)) order by w.kind, w.created_at)
      from public.smm_workspaces w where adm or exists (select 1 from public.smm_members m where m.workspace_id = w.id and m.user_id = uid)), '[]'::jsonb));
end $$;

-- ---------------- state, settings, automations, stages, goals ----------------
create or replace function public.smm_state(p_ws uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare w record;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select * into w from public.smm_workspaces where id = p_ws;
  return jsonb_build_object('ok', true, 'role', public._smm_role(p_ws),
    'workspace', jsonb_build_object('id', w.id, 'name', w.name, 'kind', w.kind, 'settings', w.settings,
       'capture_url', 'https://wllljllajadiwjdsageu.supabase.co/functions/v1/social/smm/capture', 'capture_key', case when public._smm_can(p_ws, 'owner') then w.capture_key else null end),
    'accounts', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'platform', a.platform, 'username', a.username, 'status', a.status, 'stats', a.stats, 'last_sync_at', a.last_sync_at, 'last_error', a.last_error, 'scopes', a.scopes, 'has_token', exists (select 1 from public.smm_tokens t where t.account_id = a.id)) order by a.platform) from public.smm_accounts a where a.workspace_id = p_ws), '[]'::jsonb),
    'ai', (select jsonb_build_object('provider', provider, 'model', model, 'key_hint', key_hint, 'validated_at', validated_at, 'last_error', last_error, 'has_key', secret_id is not null) from public.smm_ai where workspace_id = p_ws),
    'automations', coalesce((select jsonb_object_agg(kind, jsonb_build_object('enabled', enabled, 'live', live, 'config', config, 'updated_at', updated_at)) from public.smm_automations where workspace_id = p_ws), '{}'::jsonb),
    'stages', coalesce((select jsonb_agg(jsonb_build_object('n', n, 'name', name, 'timer_minutes', timer_minutes, 'script', script, 'followup', followup) order by n) from public.smm_stages where workspace_id = p_ws), '[]'::jsonb),
    'abtests', coalesce((select jsonb_agg(to_jsonb(t) - 'workspace_id' order by t.created_at desc) from public.smm_abtests t where t.workspace_id = p_ws), '[]'::jsonb),
    'goals', coalesce((select jsonb_agg(jsonb_build_object('period', period, 'metric', metric, 'target', target)) from public.smm_goals where workspace_id = p_ws), '[]'::jsonb),
    'counts', jsonb_build_object(
       'drafts', (select count(*) from public.smm_drafts where workspace_id = p_ws and status = 'pending'),
       'pinned', (select count(*) from public.smm_leads where workspace_id = p_ws and pinned),
       'leads', (select count(*) from public.smm_leads where workspace_id = p_ws)));
end $$;

create or replace function public.smm_settings_save(p_ws uuid, p_name text, p_settings jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare clean jsonb := '{}'::jsonb; k text;
begin
  if not public._smm_can(p_ws, 'owner') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  foreach k in array array['roadmap_link', 'offer_link', 'timezone', 'stage_rules', 'roadmap_words', 'daily_cap_total', 'burst_per_minute', 'objections'] loop
    if p_settings ? k then clean := clean || jsonb_build_object(k, p_settings -> k); end if;
  end loop;
  update public.smm_workspaces set name = coalesce(nullif(trim(left(p_name, 80)), ''), name), settings = settings || clean where id = p_ws;
  perform public._smm_log(p_ws, 'setting', null, 'Workspace settings saved', clean);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.smm_automation_save(p_ws uuid, p_kind text, p_enabled boolean, p_live boolean, p_config jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p_kind not in ('comment_reply', 'dm_opener', 'follow_draft', 'like_draft', 'intent_tag', 'stall_followup') then return jsonb_build_object('ok', false, 'error', 'kind'); end if;
  if length(coalesce(p_config, '{}'::jsonb)::text) > 20000 then return jsonb_build_object('ok', false, 'error', 'too_large'); end if;
  insert into public.smm_automations (workspace_id, kind, enabled, live, config, updated_at) values (p_ws, p_kind, coalesce(p_enabled, false), coalesce(p_live, false), coalesce(p_config, '{}'::jsonb), now())
    on conflict (workspace_id, kind) do update set enabled = excluded.enabled, live = excluded.live, config = excluded.config, updated_at = now();
  perform public._smm_log(p_ws, 'setting', null, p_kind || ': ' || case when p_enabled then (case when p_live then 'on, live' else 'on, test mode' end) else 'off' end, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.smm_stages_save(p_ws uuid, p_stages jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare s jsonb;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  for s in select * from jsonb_array_elements(coalesce(p_stages, '[]'::jsonb)) loop
    update public.smm_stages set name = left(coalesce(nullif(trim(s->>'name'), ''), name), 60),
      timer_minutes = greatest(0, least(43200, coalesce((s->>'timer_minutes')::int, timer_minutes))),
      script = left(coalesce(s->>'script', script), 2000), followup = left(coalesce(s->>'followup', followup), 2000)
    where workspace_id = p_ws and n = (s->>'n')::int;
  end loop;
  perform public._smm_log(p_ws, 'setting', null, 'DM steps and timers saved', '{}'::jsonb);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.smm_goals_save(p_ws uuid, p_goals jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare g jsonb;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  delete from public.smm_goals where workspace_id = p_ws;
  for g in select * from jsonb_array_elements(coalesce(p_goals, '[]'::jsonb)) loop
    if (g->>'target') is not null and (g->>'target')::numeric > 0 then
      insert into public.smm_goals values (p_ws, g->>'period', g->>'metric', (g->>'target')::numeric) on conflict do nothing;
    end if;
  end loop;
  return jsonb_build_object('ok', true);
end $$;

-- ---------------- leads: the engine's building blocks ----------------
-- intents from text by the workspace's intent rules
create or replace function public._smm_intents(p_ws uuid, p_text text) returns text[] language plpgsql stable security definer set search_path = public as $$
declare r jsonb; k text; w text; res text[] := '{}'; t text := ' ' || lower(coalesce(p_text, '')) || ' ';
begin
  select case when enabled then config->'rules' else null end into r from public.smm_automations where workspace_id = p_ws and kind = 'intent_tag';
  if r is null then return res; end if;
  for k in select jsonb_object_keys(r) loop
    for w in select jsonb_array_elements_text(r->k) loop
      if length(w) > 0 and position(lower(w) in t) > 0 then res := array_append(res, k); exit; end if;
    end loop;
  end loop;
  return res;
end $$;

create or replace function public._smm_set_stage(p_lead uuid, p_stage int, p_outcome text, p_why text) returns void language plpgsql security definer set search_path = public as $$
declare l record;
begin
  select * into l from public.smm_leads where id = p_lead for update;
  if not found then return; end if;
  if l.stage = p_stage and coalesce(l.outcome, '') = coalesce(p_outcome, '') then return; end if;
  update public.smm_leads set stage = p_stage, max_stage = greatest(max_stage, p_stage), stage_at = now(), outcome = p_outcome,
    won_at = case when p_outcome = 'won' then coalesce(won_at, now()) else won_at end,
    pinned = case when p_stage = 6 then false else pinned end, updated_at = now(), followups = case when p_stage <> l.stage then 0 else followups end
  where id = p_lead;
  insert into public.smm_stage_hist (workspace_id, lead_id, from_stage, to_stage, outcome) values (l.workspace_id, p_lead, l.stage, p_stage, p_outcome);
  perform public._smm_log(l.workspace_id, 'stage', p_lead, 'Step ' || l.stage || ' -> ' || p_stage || coalesce(' (' || p_outcome || ')', '') || coalesce(': ' || p_why, ''), jsonb_build_object('from', l.stage, 'to', p_stage, 'outcome', p_outcome));
end $$;

-- find or make a lead (the engine, the import and the capture endpoint use this)
create or replace function public._smm_touch_lead(p_ws uuid, p_platform text, p_ext text, p_handle text, p_source text, p_ref text, p_topic text) returns uuid language plpgsql security definer set search_path = public as $$
declare lid uuid; h text := lower(regexp_replace(coalesce(p_handle, ''), '^@', ''));
begin
  select id into lid from public.smm_leads where workspace_id = p_ws and platform = p_platform
    and ((coalesce(p_ext, '') <> '' and ext_user_id = p_ext) or (h <> '' and lower(handle) = h)) order by (ext_user_id = coalesce(p_ext, '')) desc limit 1;
  if lid is null then
    insert into public.smm_leads (workspace_id, platform, ext_user_id, handle, source, source_ref, source_topic)
      values (p_ws, p_platform, coalesce(p_ext, ''), h, p_source, left(coalesce(p_ref, ''), 200), left(coalesce(p_topic, ''), 120)) returning id into lid;
    perform public._smm_log(p_ws, 'trigger', lid, 'New lead from ' || replace(p_source, '_', ' ') || coalesce(' (' || nullif(p_topic, '') || ')', ''), jsonb_build_object('source', p_source));
  else
    update public.smm_leads set ext_user_id = case when ext_user_id = '' then coalesce(p_ext, '') else ext_user_id end,
      handle = case when handle = '' then h else handle end, updated_at = now() where id = lid;
  end if;
  return lid;
end $$;

-- a message in or out; false = we already had it (dedup by the platform's message id)
create or replace function public._smm_msg(p_ws uuid, p_lead uuid, p_dir text, p_body text, p_ext text, p_automated boolean, p_variant text) returns boolean language plpgsql security definer set search_path = public as $$
declare l record; st jsonb; nxt int; k text; w text; t text := lower(coalesce(p_body, '')); v_tags text[]; cur int;
begin
  insert into public.smm_messages (workspace_id, lead_id, dir, body, ext_id, automated, variant, stage)
    select p_ws, p_lead, p_dir, left(coalesce(p_body, ''), 4000), nullif(p_ext, ''), coalesce(p_automated, false), p_variant, (select stage from public.smm_leads where id = p_lead)
    on conflict do nothing;
  if not found then return false; end if;
  select * into l from public.smm_leads where id = p_lead;
  if p_dir = 'in' then
    v_tags := public._smm_intents(p_ws, p_body);
    update public.smm_leads set last_in_at = now(), replies = replies + 1,
      first_reply_at = case when opener_at is not null and first_reply_at is null then now() else first_reply_at end,
      intents = (select array(select distinct unnest(intents || v_tags))),
      pinned = case when pinned_reason like 'No reply%' then false else pinned end,
      pinned_reason = case when pinned_reason like 'No reply%' then '' else pinned_reason end,
      tags = array_remove(tags, 'no_reply'), updated_at = now(),
      outcome = case when outcome = 'stalled' then null else outcome end
    where id = p_lead;
    if array_length(v_tags, 1) > 0 then perform public._smm_log(p_ws, 'tag', p_lead, 'Intent: ' || array_to_string(v_tags, ', '), '{}'::jsonb); end if;
    if l.outcome = 'stalled' then perform public._smm_set_stage(p_lead, greatest(1, (select coalesce(max(from_stage), 1) from public.smm_stage_hist where lead_id = p_lead and to_stage = 6)), null, 'they replied again'); end if;
  else
    update public.smm_leads set last_out_at = now(), opener_at = coalesce(opener_at, now()), updated_at = now() where id = p_lead;
    if l.stage = 0 then perform public._smm_set_stage(p_lead, 1, null, 'opener sent'); end if;
    -- step words in what was sent move the lead forward, never back
    select settings->'stage_rules' into st from public.smm_workspaces where id = p_ws;
    if st is null then st := '{"2":["rating","elo"],"3":["goal","holding you back","want to reach"],"4":["roadmap","#roadmap"],"5":["/buy/","founding","checkout","the plan"]}'::jsonb; end if;
    nxt := null;
    for k in select jsonb_object_keys(st) loop
      for w in select jsonb_array_elements_text(st->k) loop
        if length(w) > 0 and position(lower(w) in t) > 0 and k::int > coalesce(nxt, 0) then nxt := k::int; end if;
      end loop;
    end loop;
    select stage into cur from public.smm_leads where id = p_lead;
    if nxt is not null and nxt > cur and nxt < 6 then perform public._smm_set_stage(p_lead, nxt, null, 'step words in a sent message'); end if;
  end if;
  return true;
end $$;

-- A/B: which test and variant a lead gets for a target (balanced by a hash of the lead id and the split)
create or replace function public._smm_variant(p_ws uuid, p_target text, p_stage int, p_lead uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare t record; h double precision;
begin
  select * into t from public.smm_abtests where workspace_id = p_ws and status = 'running' and target = p_target and (p_target <> 'stage' and p_target <> 'followup' or stage is not distinct from p_stage) order by created_at desc limit 1;
  if not found then return null; end if;
  h := ('x' || substr(md5(p_lead::text || t.id::text), 1, 8))::bit(32)::bigint / 4294967296.0;
  return jsonb_build_object('test', t.id, 'variant', case when h < t.split then 'A' else 'B' end, 'text', case when h < t.split then t.a_text else t.b_text end);
end $$;

create or replace function public._smm_fill(p_ws uuid, p_lead uuid, p_text text) returns text language plpgsql stable security definer set search_path = public as $$
declare l record; s jsonb; first text;
begin
  select * into l from public.smm_leads where id = p_lead; select settings into s from public.smm_workspaces where id = p_ws;
  first := nullif(split_part(coalesce(nullif(l.display_name, ''), ''), ' ', 1), '');
  return replace(replace(replace(replace(replace(replace(coalesce(p_text, ''),
    '{first_name}', coalesce(first, 'there')), '{handle}', coalesce('@' || nullif(l.handle, ''), 'there')),
    '{topic}', coalesce(nullif(l.source_topic, ''), 'chess')), '{keyword}', coalesce(nullif(l.source_ref, ''), '')),
    '{roadmap_link}', coalesce(s->>'roadmap_link', '')), '{offer_link}', coalesce(s->>'offer_link', ''));
end $$;

create or replace function public._smm_draft(p_ws uuid, p_lead uuid, p_kind text, p_text text, p_reason text, p_test uuid, p_variant text) returns uuid language plpgsql security definer set search_path = public as $$
declare did uuid;
begin
  -- one pending draft of a kind per lead: a newer one replaces the old text
  select id into did from public.smm_drafts where workspace_id = p_ws and lead_id = p_lead and kind = p_kind and status = 'pending' limit 1;
  if did is null then
    insert into public.smm_drafts (workspace_id, lead_id, kind, body, reason, stage, abtest_id, variant)
      values (p_ws, p_lead, p_kind, public._smm_fill(p_ws, p_lead, p_text), left(coalesce(p_reason, ''), 200), (select stage from public.smm_leads where id = p_lead), p_test, p_variant) returning id into did;
    perform public._smm_log(p_ws, 'draft', p_lead, initcap(replace(p_kind, '_', ' ')) || ' draft: ' || coalesce(p_reason, ''), jsonb_build_object('draft', did, 'variant', p_variant));
  else
    update public.smm_drafts set body = public._smm_fill(p_ws, p_lead, p_text), reason = left(coalesce(p_reason, ''), 200), abtest_id = p_test, variant = p_variant, created_at = now() where id = did;
  end if;
  return did;
end $$;

-- the rate and loop guards every automated send passes: 'ok' or the reason it may not go
create or replace function public._smm_guard(p_ws uuid, p_kind text, p_lead uuid) returns text language plpgsql stable security definer set search_path = public as $$
declare a record; s jsonb; cd int; cap int; tot int; burst int;
begin
  select * into a from public.smm_automations where workspace_id = p_ws and kind = p_kind;
  if not found or not a.enabled then return 'off'; end if;
  select settings into s from public.smm_workspaces where id = p_ws;
  cd := coalesce((a.config->>'cooldown_hours')::int, 72); cap := coalesce((a.config->>'daily_cap')::int, 60);
  tot := coalesce((s->>'daily_cap_total')::int, 150); burst := coalesce((s->>'burst_per_minute')::int, 8);
  if exists (select 1 from public.smm_log where workspace_id = p_ws and lead_id = p_lead and kind in ('sent', 'would_send') and meta->>'auto' = p_kind and at > now() - make_interval(hours => cd)) then return 'cooldown'; end if;
  if (select count(*) from public.smm_log where workspace_id = p_ws and kind in ('sent', 'would_send') and meta->>'auto' = p_kind and at > date_trunc('day', now())) >= cap then return 'daily_cap'; end if;
  if (select count(*) from public.smm_log where workspace_id = p_ws and kind = 'sent' and at > date_trunc('day', now())) >= tot then return 'daily_cap_total'; end if;
  if (select count(*) from public.smm_log where workspace_id = p_ws and kind = 'sent' and at > now() - interval '1 minute') >= burst then return 'burst'; end if;
  return 'ok';
end $$;

-- the dedup gate: true the first time an event is seen
create or replace function public._smm_event(p_ws uuid, p_platform text, p_kind text, p_dedup text, p_payload jsonb) returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into public.smm_events (workspace_id, platform, kind, dedup, payload) values (p_ws, p_platform, p_kind, left(p_dedup, 200), coalesce(p_payload, '{}'::jsonb)) on conflict do nothing;
  return found;
end $$;

do $$ declare f text; begin
  foreach f in array array['_smm_intents(uuid, text)', '_smm_set_stage(uuid, int, text, text)', '_smm_touch_lead(uuid, text, text, text, text, text, text)', '_smm_msg(uuid, uuid, text, text, text, boolean, text)',
    '_smm_variant(uuid, text, int, uuid)', '_smm_fill(uuid, uuid, text)', '_smm_draft(uuid, uuid, text, text, text, uuid, text)', '_smm_guard(uuid, text, uuid)', '_smm_event(uuid, text, text, text, jsonb)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
end $$;

-- ---------------- the timer: no reply in time -> tag, pin, follow-up draft (pg_cron, every 10 minutes) ----------------
create or replace function public.smm_tick() returns jsonb language plpgsql security definer set search_path = public as $$
declare r record; v jsonb; mx int; n int := 0; mins int;
begin
  for r in
    select l.*, s.timer_minutes, s.followup, s.name as stage_name
    from public.smm_leads l join public.smm_stages s on s.workspace_id = l.workspace_id and s.n = l.stage
    join public.smm_automations a on a.workspace_id = l.workspace_id and a.kind = 'stall_followup' and a.enabled
    where l.outcome is null and l.stage between 1 and 5 and s.timer_minutes > 0
      and l.last_out_at is not null and (l.last_in_at is null or l.last_in_at < l.last_out_at)
      and l.last_out_at < now() - make_interval(mins => s.timer_minutes)
      and l.timer_for is distinct from l.last_out_at
    limit 500
  loop
    mins := r.timer_minutes;
    select coalesce((config->>'max_followups')::int, 2) into mx from public.smm_automations where workspace_id = r.workspace_id and kind = 'stall_followup';
    if r.followups >= mx then
      update public.smm_leads set timer_for = r.last_out_at, tags = (select array(select distinct unnest(tags || array['no_reply']))) where id = r.id;
      perform public._smm_set_stage(r.id, 6, 'stalled', 'no reply after ' || r.followups || ' follow-ups');
    else
      update public.smm_leads set timer_for = r.last_out_at, followups = followups + 1, pinned = true,
        pinned_reason = 'No reply ' || case when mins >= 1440 then (mins / 1440) || ' day' || case when mins >= 2880 then 's' else '' end else (mins / 60) || ' h' end || ' after step ' || r.stage || ' (' || r.stage_name || ')',
        tags = (select array(select distinct unnest(tags || array['no_reply']))), updated_at = now() where id = r.id;
      perform public._smm_log(r.workspace_id, 'pin', r.id, 'Pinned: no reply at step ' || r.stage, jsonb_build_object('stage', r.stage, 'minutes', mins));
      v := public._smm_variant(r.workspace_id, 'followup', r.stage, r.id);
      perform public._smm_draft(r.workspace_id, r.id, 'follow_up', coalesce(v->>'text', nullif(r.followup, ''), 'Hey {first_name}, just checking in!'), 'No reply at step ' || r.stage || ' (' || r.stage_name || ')', (v->>'test')::uuid, v->>'variant');
    end if;
    n := n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'handled', n);
end $$;
revoke all on function public.smm_tick() from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'lc122-smm-tick';
    perform cron.schedule('lc122-smm-tick', '*/10 * * * *', 'select public.smm_tick()');
  end if;
end $$;

-- ---------------- leads and drafts for the app ----------------
create or replace function public.smm_lead_list(p_ws uuid, p_filter jsonb default '{}'::jsonb, p_limit int default 100, p_offset int default 0) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare f jsonb := coalesce(p_filter, '{}'::jsonb); q text := lower(coalesce(f->>'q', ''));
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true, 'leads', coalesce((select jsonb_agg(x order by x.pinned desc, x.updated_at desc) from (
    select l.id, l.platform, l.handle, l.display_name, l.source, l.source_ref, l.source_topic, l.intents, l.tags, l.stage, l.outcome, l.pinned, l.pinned_reason,
      l.followups, l.variant, l.stage_variants, l.opener_at, l.first_reply_at, l.last_in_at, l.last_out_at, l.replies, l.notes, l.created_at, l.updated_at,
      (select left(m.body, 140) from public.smm_messages m where m.lead_id = l.id order by m.at desc limit 1) as last_text,
      (select m.dir from public.smm_messages m where m.lead_id = l.id order by m.at desc limit 1) as last_dir,
      (select count(*) from public.smm_drafts d where d.lead_id = l.id and d.status = 'pending') as drafts
    from public.smm_leads l where l.workspace_id = p_ws
      and (f->>'stage' is null or l.stage = (f->>'stage')::int)
      and (f->>'source' is null or l.source = f->>'source')
      and (f->>'intent' is null or (f->>'intent') = any (l.intents))
      and (f->>'tag' is null or (f->>'tag') = any (l.tags))
      and (coalesce((f->>'pinned')::boolean, false) = false or l.pinned)
      and (coalesce((f->>'active')::boolean, false) = false or (l.outcome is null and l.stage between 1 and 5))
      and (q = '' or lower(l.handle) like '%' || q || '%' or lower(l.display_name) like '%' || q || '%' or lower(l.notes) like '%' || q || '%')
    order by l.pinned desc, l.updated_at desc limit greatest(1, least(coalesce(p_limit, 100), 500)) offset greatest(0, coalesce(p_offset, 0))) x), '[]'::jsonb));
end $$;

create or replace function public.smm_lead_get(p_ws uuid, p_lead uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true,
    'lead', (select to_jsonb(l) - 'workspace_id' from public.smm_leads l where l.id = p_lead and l.workspace_id = p_ws),
    'messages', coalesce((select jsonb_agg(jsonb_build_object('dir', dir, 'body', body, 'at', at, 'automated', automated, 'stage', stage, 'variant', variant) order by at) from public.smm_messages where lead_id = p_lead and workspace_id = p_ws), '[]'::jsonb),
    'drafts', coalesce((select jsonb_agg(to_jsonb(d) - 'workspace_id' order by d.created_at desc) from public.smm_drafts d where d.lead_id = p_lead and d.workspace_id = p_ws), '[]'::jsonb),
    'history', coalesce((select jsonb_agg(jsonb_build_object('from', from_stage, 'to', to_stage, 'outcome', outcome, 'at', at) order by at) from public.smm_stage_hist where lead_id = p_lead), '[]'::jsonb));
end $$;

-- a lead made or changed by hand (stage override, tags, notes, a pin)
create or replace function public.smm_lead_save(p_ws uuid, p_lead jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare lid uuid := nullif(p_lead->>'id', '')::uuid; l record; src text := coalesce(nullif(p_lead->>'source', ''), 'manual');
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if lid is null then
    if coalesce(trim(p_lead->>'handle'), '') = '' then return jsonb_build_object('ok', false, 'error', 'handle'); end if;
    if src not in ('inbound_dm', 'comment_keyword', 'follow_draft', 'like_draft', 'manual', 'import') then src := 'manual'; end if;
    lid := public._smm_touch_lead(p_ws, coalesce(nullif(p_lead->>'platform', ''), 'instagram'), '', p_lead->>'handle', src, p_lead->>'source_ref', p_lead->>'source_topic');
  end if;
  select * into l from public.smm_leads where id = lid and workspace_id = p_ws;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  update public.smm_leads set
    display_name = left(coalesce(p_lead->>'display_name', display_name), 80), notes = left(coalesce(p_lead->>'notes', notes), 2000),
    tags = case when p_lead ? 'tags' then (select array(select distinct left(t, 30) from jsonb_array_elements_text(p_lead->'tags') t limit 20)) else tags end,
    intents = case when p_lead ? 'intents' then (select array(select distinct left(t, 30) from jsonb_array_elements_text(p_lead->'intents') t limit 10)) else intents end,
    pinned = coalesce((p_lead->>'pinned')::boolean, pinned), pinned_reason = case when (p_lead->>'pinned')::boolean is false then '' when (p_lead->>'pinned')::boolean then coalesce(nullif(pinned_reason, ''), 'Pinned by hand') else pinned_reason end,
    stage_variants = case when p_lead ? 'stage_variants' then p_lead->'stage_variants' else stage_variants end,
    updated_at = now() where id = lid;
  if p_lead ? 'stage' or p_lead ? 'outcome' then
    perform public._smm_set_stage(lid, coalesce((p_lead->>'stage')::int, l.stage), nullif(p_lead->>'outcome', ''), 'set by hand');
  end if;
  return jsonb_build_object('ok', true, 'id', lid);
end $$;

-- a DM the user sent or received outside the API (TikTok, the Instagram app before the webhook, a phone call)
create or replace function public.smm_message_log(p_ws uuid, p_lead uuid, p_dir text, p_body text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p_dir not in ('in', 'out') or not exists (select 1 from public.smm_leads where id = p_lead and workspace_id = p_ws) then return jsonb_build_object('ok', false, 'error', 'bad'); end if;
  perform public._smm_msg(p_ws, p_lead, p_dir, p_body, null, false, null);
  return jsonb_build_object('ok', true);
end $$;

-- follow / like leads by paste or CSV: one lead card + an opener draft each (duplicates skipped)
create or replace function public.smm_import(p_ws uuid, p_rows jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb; lid uuid; ev text; tpl text; added int := 0; dup int := 0; existed boolean; v jsonb;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if jsonb_array_length(coalesce(p_rows, '[]'::jsonb)) > 1000 then return jsonb_build_object('ok', false, 'error', 'too_many'); end if;
  for r in select * from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) loop
    continue when coalesce(trim(r->>'handle'), '') = '';
    ev := case when r->>'event' in ('follow', 'like') then r->>'event' else 'follow' end;
    existed := exists (select 1 from public.smm_leads where workspace_id = p_ws and platform = coalesce(nullif(r->>'platform', ''), 'instagram') and lower(handle) = lower(regexp_replace(r->>'handle', '^@', '')));
    if existed or not public._smm_event(p_ws, coalesce(nullif(r->>'platform', ''), 'instagram'), ev, 'imp:' || ev || ':' || lower(r->>'handle') || ':' || coalesce(r->>'post', ''), r) then dup := dup + 1; continue; end if;
    lid := public._smm_touch_lead(p_ws, coalesce(nullif(r->>'platform', ''), 'instagram'), '', r->>'handle', ev || '_draft', r->>'post', r->>'topic');
    update public.smm_leads set display_name = left(coalesce(r->>'name', ''), 80) where id = lid and display_name = '';
    select config->>'template' into tpl from public.smm_automations where workspace_id = p_ws and kind = ev || '_draft' and enabled;
    if tpl is not null then
      v := public._smm_variant(p_ws, 'opener', null, lid);
      perform public._smm_draft(p_ws, lid, 'opener', coalesce(v->>'text', tpl), 'New ' || ev || coalesce(' on ' || nullif(r->>'topic', ''), ''), (v->>'test')::uuid, v->>'variant');
    end if;
    added := added + 1;
  end loop;
  return jsonb_build_object('ok', true, 'added', added, 'skipped_duplicates', dup);
end $$;

create or replace function public.smm_draft_list(p_ws uuid, p_status text default 'pending') returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true, 'drafts', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'kind', d.kind, 'body', d.body, 'status', d.status, 'reason', d.reason, 'stage', d.stage, 'variant', d.variant, 'created_at', d.created_at,
      'lead', jsonb_build_object('id', l.id, 'handle', l.handle, 'platform', l.platform, 'source', l.source, 'source_topic', l.source_topic, 'stage', l.stage, 'pinned', l.pinned, 'last_in_at', l.last_in_at, 'intents', l.intents)) order by l.pinned desc, d.created_at desc)
    from public.smm_drafts d left join public.smm_leads l on l.id = d.lead_id where d.workspace_id = p_ws and d.status = coalesce(p_status, 'pending') limit 300), '[]'::jsonb));
end $$;

-- edit, discard, or "I sent it" (recorded as an outgoing message; the API send goes through the social function)
create or replace function public.smm_draft_update(p_ws uuid, p_draft uuid, p_body text, p_status text) returns jsonb language plpgsql security definer set search_path = public as $$
declare d record;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select * into d from public.smm_drafts where id = p_draft and workspace_id = p_ws for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if d.status <> 'pending' then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  update public.smm_drafts set body = left(coalesce(p_body, body), 2000), status = coalesce(nullif(p_status, ''), status), done_at = case when coalesce(p_status, 'pending') <> 'pending' then now() end where id = p_draft;
  if p_status = 'sent' and d.lead_id is not null then
    perform public._smm_msg(p_ws, d.lead_id, 'out', coalesce(p_body, d.body), null, false, d.variant);
    if d.kind = 'opener' and d.abtest_id is not null then update public.smm_leads set abtest_id = d.abtest_id, variant = d.variant where id = d.lead_id and abtest_id is null; end if;
    if d.kind = 'follow_up' then update public.smm_leads set pinned = false, pinned_reason = '' where id = d.lead_id; end if;
    perform public._smm_log(p_ws, 'sent', d.lead_id, 'Sent by hand: ' || d.kind, jsonb_build_object('draft', d.id, 'variant', d.variant, 'manual', true));
  elsif p_status = 'discarded' then
    perform public._smm_log(p_ws, 'draft', d.lead_id, 'Draft discarded', jsonb_build_object('draft', d.id));
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- ---------------- A/B tests ----------------
create or replace function public.smm_abtest_save(p_ws uuid, p_test jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := nullif(p_test->>'id', '')::uuid;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if coalesce(trim(p_test->>'a_text'), '') = '' or coalesce(trim(p_test->>'b_text'), '') = '' then return jsonb_build_object('ok', false, 'error', 'texts'); end if;
  if tid is null then
    -- one running test per target / step
    update public.smm_abtests set status = 'paused' where workspace_id = p_ws and status = 'running' and target = p_test->>'target' and stage is not distinct from nullif(p_test->>'stage', '')::int;
    insert into public.smm_abtests (workspace_id, name, target, stage, a_text, b_text, split) values (p_ws, left(coalesce(p_test->>'name', ''), 80), p_test->>'target', nullif(p_test->>'stage', '')::int,
      left(p_test->>'a_text', 2000), left(p_test->>'b_text', 2000), coalesce(nullif(p_test->>'split', '')::numeric, 0.5)) returning id into tid;
  else
    update public.smm_abtests set name = left(coalesce(p_test->>'name', name), 80), a_text = left(coalesce(p_test->>'a_text', a_text), 2000), b_text = left(coalesce(p_test->>'b_text', b_text), 2000),
      split = coalesce(nullif(p_test->>'split', '')::numeric, split), status = coalesce(nullif(p_test->>'status', ''), status) where id = tid and workspace_id = p_ws;
  end if;
  perform public._smm_log(p_ws, 'setting', null, 'A/B test saved: ' || coalesce(p_test->>'name', ''), jsonb_build_object('test', tid));
  return jsonb_build_object('ok', true, 'id', tid);
end $$;

-- the numbers per variant: sent, reply rate, progression, stalled, won (pure counts from leads, messages and drafts)
create or replace function public._smm_ab_numbers(p_test uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare t record; out jsonb := '{}'::jsonb; v text;
begin
  select * into t from public.smm_abtests where id = p_test; if not found then return null; end if;
  foreach v in array array['A', 'B'] loop
    if t.target = 'opener' then
      out := out || jsonb_build_object(v, (select jsonb_build_object('sent', count(*), 'replied', count(*) filter (where first_reply_at is not null),
        'progressed', count(*) filter (where max_stage >= 3), 'stalled', count(*) filter (where outcome = 'stalled'), 'won', count(*) filter (where outcome = 'won'))
        from public.smm_leads where abtest_id = p_test and variant = v));
    elsif t.target = 'stage' then
      out := out || jsonb_build_object(v, (select jsonb_build_object('sent', count(*), 'replied', count(*) filter (where last_in_at > stage_at or max_stage > t.stage),
        'progressed', count(*) filter (where max_stage > t.stage), 'stalled', count(*) filter (where outcome = 'stalled'), 'won', count(*) filter (where outcome = 'won'))
        from public.smm_leads where workspace_id = t.workspace_id and stage_variants->>(t.stage::text) = v));
    else
      out := out || jsonb_build_object(v, (select jsonb_build_object('sent', count(*), 'replied', count(*) filter (where l.last_in_at > d.done_at),
        'progressed', count(*) filter (where l.max_stage > coalesce(d.stage, 0)), 'stalled', count(*) filter (where l.outcome = 'stalled'), 'won', count(*) filter (where l.outcome = 'won'))
        from public.smm_drafts d join public.smm_leads l on l.id = d.lead_id where d.abtest_id = p_test and d.variant = v and d.status = 'sent'));
    end if;
  end loop;
  return out;
end $$;
revoke all on function public._smm_ab_numbers(uuid) from public, anon, authenticated;

create or replace function public.smm_abtests_report(p_ws uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true, 'tests', coalesce((select jsonb_agg((to_jsonb(t) - 'workspace_id') || jsonb_build_object('numbers', public._smm_ab_numbers(t.id)) order by t.created_at desc)
    from public.smm_abtests t where t.workspace_id = p_ws), '[]'::jsonb));
end $$;

-- the winner's text becomes the template (opener -> dm_opener + follow / like drafts; stage -> its script; follow-up -> its follow-up)
create or replace function public.smm_abtest_winner(p_ws uuid, p_test uuid, p_winner text) returns jsonb language plpgsql security definer set search_path = public as $$
declare t record; txt text;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p_winner not in ('A', 'B') then return jsonb_build_object('ok', false, 'error', 'winner'); end if;
  select * into t from public.smm_abtests where id = p_test and workspace_id = p_ws; if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  txt := case when p_winner = 'A' then t.a_text else t.b_text end;
  update public.smm_abtests set status = 'done', winner = p_winner, ended_at = now() where id = p_test;
  if t.target = 'opener' then
    update public.smm_automations set config = jsonb_set(config, '{template}', to_jsonb(txt)) where workspace_id = p_ws and kind in ('dm_opener', 'follow_draft');
  elsif t.target = 'stage' then update public.smm_stages set script = txt where workspace_id = p_ws and n = t.stage;
  else update public.smm_stages set followup = txt where workspace_id = p_ws and n = t.stage; end if;
  perform public._smm_log(p_ws, 'setting', null, 'A/B winner ' || p_winner || ' promoted: ' || t.name, jsonb_build_object('test', p_test));
  return jsonb_build_object('ok', true);
end $$;

-- ---------------- KPIs, goals, analysis, log ----------------
create or replace function public.smm_kpis(p_ws uuid, p_from timestamptz, p_to timestamptz) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare f timestamptz := coalesce(p_from, now() - interval '30 days'); t timestamptz := coalesce(p_to, now()); res jsonb; rw text[]; is_own boolean; buys bigint;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select coalesce(nullif(array(select jsonb_array_elements_text(coalesce(settings->'roadmap_words', '[]'::jsonb))), '{}'::text[]), array['roadmap', '#roadmap']), kind = 'owner' into rw, is_own from public.smm_workspaces where id = p_ws;
  with lp as (select * from public.smm_leads where workspace_id = p_ws and created_at between f and t),
       op as (select * from public.smm_leads where workspace_id = p_ws and opener_at between f and t),
       rt as (select extract(epoch from (o.at - i.at)) / 60 as mins from public.smm_messages i
              join lateral (select at from public.smm_messages o where o.lead_id = i.lead_id and o.dir = 'out' and o.at > i.at order by o.at limit 1) o on true
              where i.workspace_id = p_ws and i.dir = 'in' and i.at between f and t)
  select jsonb_build_object(
    'leads', (select count(*) from lp),
    'leads_by_source', coalesce((select jsonb_object_agg(source, n) from (select source, count(*) n from lp group by source) x), '{}'::jsonb),
    'openers', (select count(*) from op),
    'first_replies', (select count(*) from op where first_reply_at is not null),
    'reply_rate', (select case when count(*) > 0 then round(100.0 * count(*) filter (where first_reply_at is not null) / count(*), 1) else null end from op),
    'active_by_stage', coalesce((select jsonb_object_agg(stage, n) from (select stage, count(*) n from public.smm_leads where workspace_id = p_ws and outcome is null and stage between 1 and 5 group by stage) x), '{}'::jsonb),
    'followups_pending', (select count(*) from public.smm_drafts where workspace_id = p_ws and kind = 'follow_up' and status = 'pending'),
    'followups_sent', (select count(*) from public.smm_drafts where workspace_id = p_ws and kind = 'follow_up' and status = 'sent' and done_at between f and t),
    'pinned', (select count(*) from public.smm_leads where workspace_id = p_ws and pinned),
    'roadmaps', (select count(distinct m.lead_id) from public.smm_messages m where m.workspace_id = p_ws and m.dir = 'out' and m.at between f and t and exists (select 1 from unnest(rw) w where position(lower(w) in lower(m.body)) > 0))
                + (select count(*) from public.smm_stage_hist h where h.workspace_id = p_ws and h.to_stage = 4 and h.at between f and t and not exists (select 1 from public.smm_messages m where m.lead_id = h.lead_id and m.dir = 'out' and exists (select 1 from unnest(rw) w where position(lower(w) in lower(m.body)) > 0))),
    'qualified', (select count(distinct lead_id) from public.smm_stage_hist where workspace_id = p_ws and to_stage >= 3 and at between f and t),
    'won', (select count(*) from public.smm_leads where workspace_id = p_ws and won_at between f and t),
    'stalled', (select count(*) from public.smm_stage_hist where workspace_id = p_ws and outcome = 'stalled' and at between f and t),
    'response_minutes', (select round(percentile_cont(0.5) within group (order by mins)::numeric, 0) from rt),
    'velocity_days', (select round(avg(extract(epoch from (won_at - opener_at)) / 86400)::numeric, 1) from public.smm_leads where workspace_id = p_ws and won_at between f and t and opener_at is not null),
    'top_topics', coalesce((select jsonb_agg(x) from (select coalesce(nullif(source_topic, ''), nullif(source_ref, ''), source) as topic, count(*) as leads, count(*) filter (where first_reply_at is not null) as replied, count(*) filter (where outcome = 'won') as won
        from lp group by 1 order by count(*) desc limit 8) x), '[]'::jsonb),
    'goals', coalesce((select jsonb_agg(jsonb_build_object('period', period, 'metric', metric, 'target', target)) from public.smm_goals where workspace_id = p_ws), '[]'::jsonb)
  ) into res;
  if is_own then
    begin execute 'select count(*) from public.lc45_payment_events where source = ''dm'' and status = ''done'' and created_at between $1 and $2' into buys using f, t;
    exception when undefined_table or undefined_column then buys := null; end;
    res := res || jsonb_build_object('purchases', buys);
  end if;
  return jsonb_build_object('ok', true, 'from', f, 'to', t, 'kpi', res);
end $$;

-- the drop-off per step, the objections, the replies per hour: the rules behind "what works, what does not"
create or replace function public.smm_analysis(p_ws uuid, p_days int default 60) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare f timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 60), 365))); obj jsonb;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select coalesce(settings->'objections', '{"price":["expensive","price","cost","how much","money"],"time":["no time","busy","later","not now"],"doubt":["does it work","scam","not sure","think about it"],"coach":["already have a coach","my coach"],"level":["too low","beginner","too good"]}'::jsonb) into obj from public.smm_workspaces where id = p_ws;
  return jsonb_build_object('ok', true, 'days', p_days,
    'funnel', coalesce((select jsonb_agg(jsonb_build_object('stage', s.n, 'name', s.name,
        'reached', (select count(*) from public.smm_leads l where l.workspace_id = p_ws and l.max_stage >= s.n and l.opener_at > f),
        'next', (select count(*) from public.smm_leads l where l.workspace_id = p_ws and l.max_stage >= s.n + 1 and l.opener_at > f),
        'mature', (select count(*) from public.smm_leads l where l.workspace_id = p_ws and l.max_stage >= s.n and l.opener_at > f and (l.max_stage > s.n or l.outcome is not null or l.stage_at < now() - make_interval(mins => greatest(s.timer_minutes, 1440)))),
        'stalled_here', (select count(*) from public.smm_stage_hist h where h.workspace_id = p_ws and h.from_stage = s.n and h.outcome = 'stalled' and h.at > f),
        'reply_minutes', (select round(percentile_cont(0.5) within group (order by extract(epoch from (m.at - (select max(o.at) from public.smm_messages o where o.lead_id = m.lead_id and o.dir = 'out' and o.at < m.at))) / 60)::numeric, 0)
           from public.smm_messages m where m.workspace_id = p_ws and m.dir = 'in' and m.stage = s.n and m.at > f)) order by s.n)
      from public.smm_stages s where s.workspace_id = p_ws and s.n between 1 and 5), '[]'::jsonb),
    'objections', coalesce((select jsonb_object_agg(k, n) from (select k, count(distinct m.lead_id) n from public.smm_messages m, jsonb_each(obj) e(k, words)
        where m.workspace_id = p_ws and m.dir = 'in' and m.at > f and exists (select 1 from jsonb_array_elements_text(e.words) w where position(lower(w) in lower(m.body)) > 0) group by k) x), '{}'::jsonb),
    'objection_stage', coalesce((select jsonb_object_agg(k, st) from (select k, mode() within group (order by m.stage) st from public.smm_messages m, jsonb_each(obj) e(k, words)
        where m.workspace_id = p_ws and m.dir = 'in' and m.at > f and exists (select 1 from jsonb_array_elements_text(e.words) w where position(lower(w) in lower(m.body)) > 0) group by k) x), '{}'::jsonb),
    'by_source', coalesce((select jsonb_agg(x) from (select source, count(*) leads, count(*) filter (where first_reply_at is not null) replied, count(*) filter (where max_stage >= 3) qualified, count(*) filter (where outcome = 'won') won
        from public.smm_leads where workspace_id = p_ws and created_at > f group by source order by count(*) desc) x), '[]'::jsonb),
    'reply_hours', coalesce((select jsonb_object_agg(h, n) from (select extract(hour from at)::int h, count(*) n from public.smm_messages where workspace_id = p_ws and dir = 'in' and at > f group by 1) x), '{}'::jsonb),
    'samples', coalesce((select jsonb_agg(jsonb_build_object('stage', stage, 'dir', dir, 'body', left(body, 300))) from (select stage, dir, body from public.smm_messages where workspace_id = p_ws and at > f and body <> '' order by at desc limit 120) x), '[]'::jsonb));
end $$;

create or replace function public.smm_log_list(p_ws uuid, p_kinds text[] default null, p_limit int default 200) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true,
    'digest', coalesce((select jsonb_object_agg(kind, n) from (select kind, count(*) n from public.smm_log where workspace_id = p_ws and at > now() - interval '24 hours' group by kind) x), '{}'::jsonb),
    'log', coalesce((select jsonb_agg(jsonb_build_object('at', g.at, 'kind', g.kind, 'detail', g.detail, 'lead', g.lead_id, 'handle', l.handle, 'meta', g.meta) order by g.at desc)
      from (select * from public.smm_log where workspace_id = p_ws and (p_kinds is null or kind = any (p_kinds)) order by at desc limit greatest(1, least(coalesce(p_limit, 200), 1000))) g
      left join public.smm_leads l on l.id = g.lead_id), '[]'::jsonb));
end $$;

-- ---------------- the AI key: Supabase Vault, never readable by the browser ----------------
create or replace function public.smm_ai_save(p_ws uuid, p_provider text, p_model text, p_key text) returns jsonb language plpgsql security definer set search_path = public, vault as $$
declare cur record; sid uuid;
begin
  if not public._smm_can(p_ws, 'owner') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p_provider not in ('anthropic', 'openai', 'gemini') then return jsonb_build_object('ok', false, 'error', 'provider'); end if;
  select * into cur from public.smm_ai where workspace_id = p_ws;
  if coalesce(p_key, '') <> '' then
    if length(p_key) < 20 or length(p_key) > 300 or p_key ~ '\s' then return jsonb_build_object('ok', false, 'error', 'key_format'); end if;
    if cur.secret_id is not null then
      perform vault.update_secret(cur.secret_id, p_key, 'smm_ai_' || p_ws::text, 'LC122 AI key of a Social Media Manager workspace'); sid := cur.secret_id;
    else
      sid := vault.create_secret(p_key, 'smm_ai_' || p_ws::text, 'LC122 AI key of a Social Media Manager workspace');
    end if;
  else sid := cur.secret_id; end if;
  if sid is null then return jsonb_build_object('ok', false, 'error', 'no_key'); end if;
  insert into public.smm_ai (workspace_id, provider, model, key_hint, secret_id, validated_at, last_error, updated_at)
    values (p_ws, p_provider, left(coalesce(p_model, ''), 80), case when coalesce(p_key, '') <> '' then '••••' || right(p_key, 4) else coalesce(cur.key_hint, '') end, sid, null, null, now())
    on conflict (workspace_id) do update set provider = excluded.provider, model = excluded.model, key_hint = excluded.key_hint, secret_id = excluded.secret_id, validated_at = null, last_error = null, updated_at = now();
  perform public._smm_log(p_ws, 'ai', null, 'AI key saved for ' || p_provider || ' (' || (select key_hint from public.smm_ai where workspace_id = p_ws) || ')', '{}'::jsonb);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.smm_ai_delete(p_ws uuid) returns jsonb language plpgsql security definer set search_path = public, vault as $$
declare sid uuid;
begin
  if not public._smm_can(p_ws, 'owner') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select secret_id into sid from public.smm_ai where workspace_id = p_ws;
  if sid is not null then delete from vault.secrets where id = sid; end if;
  delete from public.smm_ai where workspace_id = p_ws;
  perform public._smm_log(p_ws, 'ai', null, 'AI key deleted', '{}'::jsonb);
  return jsonb_build_object('ok', true);
end $$;

-- an account kept by hand (TikTok, a platform without an API yet): status manual and stats typed in
create or replace function public.smm_account_manual(p_ws uuid, p_platform text, p_username text, p_stats jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p_platform not in ('instagram', 'tiktok', 'youtube', 'facebook', 'other') then return jsonb_build_object('ok', false, 'error', 'platform'); end if;
  insert into public.smm_accounts (workspace_id, platform, username, status, stats, last_sync_at) values (p_ws, p_platform, left(coalesce(p_username, ''), 80), 'manual', coalesce(p_stats, '{}'::jsonb) || jsonb_build_object('source', 'typed'), now())
    on conflict (workspace_id, platform) do update set username = case when smm_accounts.status = 'connected' then smm_accounts.username else excluded.username end,
      stats = smm_accounts.stats || excluded.stats, status = case when smm_accounts.status = 'connected' then 'connected' else 'manual' end, last_sync_at = now(), updated_at = now();
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.smm_account_disconnect(p_ws uuid, p_platform text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws, 'owner') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  delete from public.smm_tokens where account_id in (select id from public.smm_accounts where workspace_id = p_ws and platform = p_platform);
  update public.smm_accounts set status = 'disconnected', external_id = '', updated_at = now() where workspace_id = p_ws and platform = p_platform;
  perform public._smm_log(p_ws, 'sync', null, p_platform || ' disconnected', '{}'::jsonb);
  return jsonb_build_object('ok', true);
end $$;

do $$ declare f text; begin
  foreach f in array array['smm_bootstrap()', 'smm_state(uuid)', 'smm_settings_save(uuid, text, jsonb)', 'smm_automation_save(uuid, text, boolean, boolean, jsonb)', 'smm_stages_save(uuid, jsonb)',
    'smm_goals_save(uuid, jsonb)', 'smm_lead_list(uuid, jsonb, int, int)', 'smm_lead_get(uuid, uuid)', 'smm_lead_save(uuid, jsonb)', 'smm_message_log(uuid, uuid, text, text)', 'smm_import(uuid, jsonb)',
    'smm_draft_list(uuid, text)', 'smm_draft_update(uuid, uuid, text, text)', 'smm_abtest_save(uuid, jsonb)', 'smm_abtests_report(uuid)', 'smm_abtest_winner(uuid, uuid, text)', 'smm_kpis(uuid, timestamptz, timestamptz)',
    'smm_analysis(uuid, int)', 'smm_log_list(uuid, text[], int)', 'smm_ai_save(uuid, text, text, text)', 'smm_ai_delete(uuid)', 'smm_account_manual(uuid, text, text, jsonb)', 'smm_account_disconnect(uuid, text)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;

-- 90 days of log and events is enough (keeps the tables small)
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'lc122-smm-cleanup';
    perform cron.schedule('lc122-smm-cleanup', '23 4 * * *', $c$delete from public.smm_log where at < now() - interval '90 days'; delete from public.smm_events where at < now() - interval '90 days'$c$);
  end if;
end $$;
